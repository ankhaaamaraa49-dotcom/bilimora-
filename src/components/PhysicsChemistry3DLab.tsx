import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  FlaskConical,
  Gauge,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Droplets,
  Flame,
  Volume2,
  VolumeX,
  BrainCircuit,
  Hand,
  Atom,
  Sparkles,
  Send,
  AlertTriangle,
  Loader2,
  Zap,
  Lightbulb,
  Microscope,
  Timer,
  Play,
  Pause,
  RotateCw,
  Move,
  Package,
  Compass,
  Radio,
  Scale,
  Download,
  BookmarkPlus,
  Trash2,
  Image as ImageIcon,
  Wand2,
  RefreshCw,
} from 'lucide-react';
import { createShivaStudioRenderer, scheduleNextLoopFrame } from './shiva/three/shiva3dShared.ts';
import {
  buildPhysicsChemistryLabScene,
  type Lab3DHandles,
  type LabGrabbableItem,
} from './shiva/three/lab3dSceneBuilder.ts';
import { buildArchi3DExperimentScene, type Archi3DSceneInstance } from './shiva/three/lab3dArchiScene.ts';
import {
  computeChemFlaskState,
  computeElectrolysisState,
  computeOpticsState,
  computeSpringEquilibrium,
  GRAVITY_PRESETS,
  LAB3D_THINKING_MISSIONS,
  OPTICS_GLASS_PRESETS,
  stepDampedSpring,
  type ChemLabExperimentId,
  type GravityPlanetId,
  type OpticsGlassId,
  type SpringCouplingMode,
} from '../utils/lab3dPhysicsChem.ts';
import {
  CATEGORY_META,
  PERIODIC_ELEMENTS,
  REACTION_MEDIA,
  simulateElementDrop,
  type ElementDropOutcome,
  type PeriodicElement,
  type ReactionMediumId,
} from '../data/periodicTableData.ts';
import {
  buildDeterministicArchi3DExperiment,
  QUICK_ARCHI_3D_PROMPTS_BY_LANG,
  QUICK_ILLUSTRATION_PROMPTS_BY_LANG,
  shouldRoutePromptToIllustration,
  type Archi3DSimSpec,
} from '../utils/archiLab3dEngine.ts';
import type { AcidType, IndicatorType } from '../utils/scienceLabsMath.ts';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import {
  CATEGORY_META_I18N,
  getLocalizedElementName,
  getLocalizedElementNote,
  GRAVITY_PRESET_I18N,
  LAB3D_MISSIONS_I18N,
  LAB3D_PART_CATEGORIES_I18N,
  OPTICS_GLASS_I18N,
  REACTION_MEDIA_I18N,
} from '../i18n/labsTranslations.ts';
import type { FipiLab3dPreset } from '../data/fipiExamBank.ts';
import { saveReproRecord } from '../utils/bilimoraCoreStore.ts';
import { apiFetch } from '../services/apiClient.ts';
import { RenderTelemetryHud } from './three/RenderTelemetryHud.tsx';

interface PhysicsChemistry3DLabProps {
  labPreset?: FipiLab3dPreset | null;
  onOpenAiTeacher: (presetPrompt?: string) => void;
  onRecordSelfAttempt?: (subject: string, topic: string) => void;
}

type StageMode = 'bench' | 'archi_3d' | 'illustration';
type IllustrationStyle = 'illustration' | 'realistic' | 'diagram' | 'concept' | 'sketch';
type IllustrationAspect = '16:9' | '4:3' | '1:1';
type InteractionMode = 'interact' | 'grab';
type CameraPresetId = 'overview' | 'optics' | 'physics' | 'chemistry' | 'electro' | 'shelf' | 'top';
type DockTabId = 'physics' | 'chemistry' | 'optics_electro' | 'view';

// Module-level reusable math helpers (zero GC inside animation loop)
const _dummyObj = new THREE.Object3D();
const _targetLiquidColor = new THREE.Color();
const _targetRoundColor = new THREE.Color();
const _targetPrecipColor = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _planeHit = new THREE.Vector3();
const _localHit = new THREE.Vector3();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _vecD = new THREE.Vector3();

function getPartRestOffset(id: string): number {
  if (id === 'micropipette') return 0.138;
  if (id === 'pestle-rod') return 0.06;
  if (id === 'crucible-tongs') return 0.008;
  return 0;
}

const CAL_WEIGHTS_G = [50, 100, 250, 500] as const;
const CAL_WEIGHT_HEIGHT_MAP: Record<number, number> = {
  50: 0.036,
  100: 0.044,
  250: 0.056,
  500: 0.068,
};

function parseCalWeightG(id?: string | null): number | null {
  if (!id) return null;
  const m = /^cal-weight-(\d+)g$/.exec(id);
  if (!m) return null;
  const g = parseInt(m[1], 10);
  return CAL_WEIGHTS_G.includes(g as (typeof CAL_WEIGHTS_G)[number]) ? g : null;
}

function csvCell(value: string | number): string {
  const s = String(value);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

interface LabMeasurementRow {
  id: string;
  massG: number;
  forceN: number;
  extensionMm: number;
  kEff: number;
  kExp: number | null;
  periodS: number;
  gravityLabel: string;
}

const ANCHORED_RIG_IDS = new Set<string>([
  'physics-gantry',
  'oak-weight-tray',
  'magnetic-stirrer',
  'dc-psu',
  'oscilloscope',
  'centrifuge',
  'electrolysis-cell',
  'laser-emitter',
  'dispersion-screen',
  'microscope',
  'pipette-stand',
  'balance-scale',
  'tripod-stand',
  'liebig-condenser',
  'test-tube-rack',
]);

function getVesselRadius(id: string): number {
  if (id === 'erlenmeyer-flask' || id === 'beaker-400ml' || id === 'round-boiling-flask') return 0.145;
  if (id === 'coll-beaker' || id === 'graduated-cylinder' || id === 'mortar-bowl') return 0.115;
  if (id.startsWith('test-tube-')) return 0.055;
  if (id.startsWith('cal-weight-')) return 0.068;
  if (id.startsWith('reagent-')) return 0.088;
  if (id === 'bunsen-burner' || id === 'spirit-lamp' || id === 'wash-bottle') return 0.11;
  if (id === 'porcelain-crucible' || id === 'uranium-sample' || id === 'magnetic-compass') return 0.095;
  if (id === 'knife-switch' || id === 'edison-bulb' || id === 'ammeter' || id === 'ph-meter') return 0.14;
  return 0.09;
}

function getVesselMass(id: string): number {
  if (id === 'cal-weight-500g') return 2.4;
  if (id === 'cal-weight-250g') return 1.6;
  if (id === 'cal-weight-100g') return 1.1;
  if (id === 'cal-weight-50g') return 0.7;
  if (id.startsWith('test-tube-')) return 0.42;
  if (id === 'spirit-cap' || id === 'glass-stir-rod' || id === 'pestle-rod') return 0.38;
  if (id === 'porcelain-crucible' || id === 'crucible-tongs' || id === 'uranium-sample') return 0.58;
  if (id === 'erlenmeyer-flask' || id === 'beaker-400ml' || id === 'round-boiling-flask') return 1.25;
  if (id === 'ammeter' || id === 'ph-meter' || id === 'knife-switch' || id === 'edison-bulb') return 1.9;
  return 0.85;
}

interface VesselPhysicsState {
  vx: number;
  vz: number;
  vy: number;
  yOff: number;
  rotVel: number;
  tiltX: number;
  tiltZ: number;
  tiltVelX: number;
  tiltVelZ: number;
  radius: number;
  mass: number;
  movable: boolean;
}

function playProceduralLabTone(
  kind: 'pluck' | 'drop' | 'splash' | 'check' | 'explosion',
  enabled: boolean
) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (kind === 'explosion') {
      // Sub-bass punch
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(135, now);
      subOsc.frequency.exponentialRampToValueAtTime(28, now + 0.48);
      subGain.gain.setValueAtTime(0.28, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      subOsc.connect(subGain);
      subGain.connect(ctx.destination);
      subOsc.start(now);
      subOsc.stop(now + 0.56);

      // Filtered white-noise boom tail
      const sampleRate = ctx.sampleRate || 44100;
      const bufLen = Math.floor(sampleRate * 0.72);
      const buf = ctx.createBuffer(1, bufLen, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 1.35);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1650, now);
      filter.frequency.exponentialRampToValueAtTime(85, now + 0.65);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.22, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.72);

      setTimeout(() => {
        ctx.close().catch(() => {});
      }, 820);
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (kind === 'pluck') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.16);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    } else if (kind === 'splash') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.24);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    } else if (kind === 'drop') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.08);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    }
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 340);
  } catch {
    // Ignore blocked audio context
  }
}

export const PhysicsChemistry3DLab: React.FC<PhysicsChemistry3DLabProps> = ({
  labPreset,
  onOpenAiTeacher,
  onRecordSelfAttempt,
}) => {
  const { lang, tr } = useLanguage();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const handlesRef = useRef<Lab3DHandles | null>(null);
  const archiInstanceRef = useRef<Archi3DSceneInstance | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const cameraTransitionRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(0.0, 2.74, 5.72),
    target: new THREE.Vector3(0.0, 1.38, -0.05),
  });

  // UI & Viewport State
  const [stageMode, setStageMode] = useState<StageMode>('bench');
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('interact');
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [carriedPartId, setCarriedPartId] = useState<string | null>(null);
  const [partCatalogOpen, setPartCatalogOpen] = useState(false);
  const [labParts, setLabParts] = useState<Array<{
    id: string;
    category: LabGrabbableItem['category'];
    reagentSymbol?: string;
    names: LabGrabbableItem['names'];
  }>>([]);
  const [reagentDropReady, setReagentDropReady] = useState<string | null>(null);
  const [webglErrorKind, setWebglErrorKind] = useState<'no_webgl' | 'context_lost' | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [dockTab, setDockTab] = useState<DockTabId>('physics');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('overview');
  const [showForceVectors, setShowForceVectors] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [blindMode, setBlindMode] = useState(false);
  const [isDragOverFlask, setIsDragOverFlask] = useState(false);

  // Physics Rig Parameters
  const [massKg, setMassKg] = useState(0.4);
  const [hookWeightsG, setHookWeightsG] = useState<number[]>([]);
  const [balanceWeightsG, setBalanceWeightsG] = useState<number[]>([]);
  const [balanceSampleMassG, setBalanceSampleMassG] = useState<number>(250);
  const [weightDropZone, setWeightDropZone] = useState<'hook' | 'balance' | null>(null);
  const [measurementLog, setMeasurementLog] = useState<LabMeasurementRow[]>([]);
  const [savedReproBadge, setSavedReproBadge] = useState<string | null>(null);
  const [stiffness1, setStiffness1] = useState(50);
  const [stiffness2, setStiffness2] = useState(75);
  const [couplingMode, setCouplingMode] = useState<SpringCouplingMode>('single');
  const [gravityPlanet, setGravityPlanet] = useState<GravityPlanetId>('earth');
  const [dampingNs, setDampingNs] = useState(0.45);
  const balanceBeamTiltRef = useRef(0);
  const toggleWeightOnHookRef = useRef<(g: number) => void>(() => {});
  const attachWeightToHookRef = useRef<(g: number) => void>(() => {});
  const attachWeightToBalanceRef = useRef<(g: number) => void>(() => {});

  // Chemistry Rig Parameters
  const [chemExperiment, setChemExperiment] = useState<ChemLabExperimentId>('titration');
  const [acidType, setAcidType] = useState<AcidType>('acetic');
  const [indicator, setIndicator] = useState<IndicatorType>('phenolphthalein');
  const [addedReagentMl, setAddedReagentMl] = useState(12.5);
  const [temperatureC, setTemperatureC] = useState(25);
  const [evaporationPct, setEvaporationPct] = useState(0);
  const [autoDrip, setAutoDrip] = useState(false);
  const [stirrerRpm, setStirrerRpm] = useState(420);
  const [centrifugeRpm, setCentrifugeRpm] = useState(1800);
  const vesselPhysicsRef = useRef<Map<string, VesselPhysicsState>>(new Map());
  const dragMotionRef = useRef({ lastX: 0, lastZ: 0, vx: 0, vz: 0, active: false, downScreenX: 0, downScreenY: 0, moved: false });
  const lastClinkTimeRef = useRef(0);
  const evaporationRef = useRef(0);

  // Optics Bench Parameters
  const [laserEnabled, setLaserEnabled] = useState(true);
  const [dispersionMode, setDispersionMode] = useState<'mono' | 'white'>('white');
  const [glassMaterial, setGlassMaterial] = useState<OpticsGlassId>('flint');
  const [wavelengthNm, setWavelengthNm] = useState(530);
  const [incidenceDeg, setIncidenceDeg] = useState(48);

  // Electricity & Electrolysis & Oscilloscope Parameters
  const [circuitClosed, setCircuitClosed] = useState(true);
  const [voltageV, setVoltageV] = useState(6.0);
  const [resistanceOhms, setResistanceOhms] = useState(8);
  const [oscFreqHz, setOscFreqHz] = useState(240);

  // Microscope & Digital Stopwatch Parameters
  const [microscopeObjIdx, setMicroscopeObjIdx] = useState<0 | 1 | 2>(0);
  const [stopwatchRunning, setStopwatchRunning] = useState(false);

  // Periodic Table Element Drop State
  const [selectedMedium, setSelectedMedium] = useState<ReactionMediumId>('water');
  const [selectedElement, setSelectedElement] = useState<PeriodicElement | null>(
    PERIODIC_ELEMENTS.find((e) => e.symbol === 'Na') || null
  );
  const [lastDropOutcome, setLastDropOutcome] = useState<ElementDropOutcome | null>(null);
  const [showPeriodicTable, setShowPeriodicTable] = useState(true);

  // Archi 3D Experiment Generator State
  const defaultArchiPrompt = tr(
    'Насколько далеко Солнце от Земли?',
    'Нар Дэлхийгээс хэр хол оршдог вэ?',
    'How far is the Sun from Earth?'
  );
  const prevDefaultPromptRef = useRef(defaultArchiPrompt);
  const [archiPrompt, setArchiPrompt] = useState(defaultArchiPrompt);
  const [archiLoading, setArchiLoading] = useState(false);
  const [archiSpec, setArchiSpec] = useState<Archi3DSimSpec | null>(() =>
    buildDeterministicArchi3DExperiment(defaultArchiPrompt, lang)
  );
  const [archiSource, setArchiSource] = useState<'deterministic' | 'ai' | 'fallback'>('deterministic');

  // Text-to-Illustration Studio State (/api/draw)
  const [illustrationStyle, setIllustrationStyle] = useState<IllustrationStyle>('illustration');
  const [illustrationAspect, setIllustrationAspect] = useState<IllustrationAspect>('16:9');
  const [illustrationLoading, setIllustrationLoading] = useState(false);
  const [illustrationError, setIllustrationError] = useState<string | null>(null);
  const [illustrationResult, setIllustrationResult] = useState<{
    imageDataUrl: string;
    caption: string;
    prompt: string;
    style: IllustrationStyle;
    aspectRatio: IllustrationAspect;
  } | null>(null);
  const illustrationAbortRef = useRef<AbortController | null>(null);

  // POE Thinking Mission State
  const [missionIdx, setMissionIdx] = useState(0);
  const [missionSelections, setMissionSelections] = useState<Record<string, number>>({});
  const [missionNumericInputs, setMissionNumericInputs] = useState<Record<string, string>>({});
  const [missionChecked, setMissionChecked] = useState<Record<string, boolean>>({});
  const [studentReasoningNotes, setStudentReasoningNotes] = useState<Record<string, string>>({});

  // Live telemetry readout state
  const [liveDynoForceN, setLiveDynoForceN] = useState(3.92);
  const [liveExtensionMm, setLiveExtensionMm] = useState(78.5);
  const [liveGeigerCpm, setLiveGeigerCpm] = useState(1420);
  const [liveGeigerDose, setLiveGeigerDose] = useState(7.38);
  const [liveCompassDeg, setLiveCompassDeg] = useState(18);

  // Drag / carry / selection mutable refs
  const dragRef = useRef<{
    item: LabGrabbableItem;
    grabOffsetX: number;
    grabOffsetZ: number;
    dropWorldY: number;
  } | null>(null);
  const activePartIdsRef = useRef<{ selectedId: string | null; carriedId: string | null }>({
    selectedId: null,
    carriedId: null,
  });

  // Mutable animation refs (zero React re-renders inside RAF)
  const springSimRef = useRef({
    xMeters: 0.078,
    vMs: 0,
    secondaryXMeters: 0.052,
    secondaryVMs: 0,
  });
  const dropAnimRef = useRef({ active: false, y: 0.54 });
  const elementFxRef = useRef({
    dropping: false,
    dropY: 0.77,
    sampleHex: '#F43F5E',
    splashTimer: 0,
    flameTimer: 0,
    flameHex: '#FBBF24',
    hasPrecipitate: false,
    precipHex: '#C2410C',
    overrideLiquidHex: null as string | null,
    overrideBubbleBoost: 0,
    overrideVaporBoost: 0,
    overrideTimer: 0,
    isAlkaliSkitter: false,
    skitterTimer: 0,
    skitterDuration: 4.6,
    skitterX: 0,
    skitterZ: 0,
  });
  const explosionRef = useRef({
    active: false,
    elapsed: 0,
    duration: 2.6,
    intensity: 1.0,
    colorHex: '#FACC15',
    dropletHex: '#EC4899',
    pendingDelay: -1,
    pendingIntensity: 1.0,
    pendingColorHex: '#FACC15',
    pendingDropletHex: '#EC4899',
    secondPopDelay: -1,
    shakeTimer: 0,
    shakeAmp: 0,
    lastShakeX: 0,
    lastShakeY: 0,
    lastShakeZ: 0,
  });
  const explosionSeedsRef = useRef({
    sparks: Array.from({ length: 90 }, (_, i) => {
      const a = ((i * 137.508) % 360) * (Math.PI / 180);
      const elev = 0.22 + ((i * 31) % 100) / 115;
      const spd = 1.0 + ((i * 53) % 100) / 48;
      return {
        vx: Math.cos(a) * Math.cos(elev) * spd,
        vy: Math.sin(elev) * spd * 1.35 + 0.55,
        vz: Math.sin(a) * Math.cos(elev) * spd,
        scale: 0.7 + (i % 5) * 0.22,
        rotSpd: 5 + (i % 7) * 1.8,
      };
    }),
    smoke: Array.from({ length: 36 }, (_, i) => {
      const a = ((i * 97.4) % 360) * (Math.PI / 180);
      const r = 0.04 + ((i * 23) % 100) / 420;
      return {
        ox: Math.cos(a) * r,
        oz: Math.sin(a) * r,
        vy: 0.42 + (i % 6) * 0.11,
        driftX: Math.cos(a) * (0.14 + (i % 4) * 0.05),
        driftZ: Math.sin(a) * (0.14 + (i % 4) * 0.05),
        baseScale: 0.55 + (i % 5) * 0.18,
        delay: (i % 12) * 0.035,
      };
    }),
    droplets: Array.from({ length: 48 }, (_, i) => {
      const a = ((i * 71.2) % 360) * (Math.PI / 180);
      const rSpd = 0.28 + ((i * 37) % 100) / 155;
      return {
        vx: Math.cos(a) * rSpd,
        vy: 1.15 + ((i * 41) % 100) / 85,
        vz: Math.sin(a) * rSpd,
        scale: 0.55 + (i % 4) * 0.24,
      };
    }),
  });
  const precipSeedsRef = useRef(
    Array.from({ length: 72 }, (_, i) => ({
      angle: ((i * 137.5) % 360) * (Math.PI / 180),
      r: 0.015 + ((i * 29) % 100) / 900,
      yOffset: (i % 7) * 0.004,
      fallSpeed: 0.14 + (i % 5) * 0.03,
      progress: 0,
    }))
  );
  const bubbleSeedsRef = useRef(
    Array.from({ length: 96 }, (_, i) => ({
      angle: ((i * 137.5) % 360) * (Math.PI / 180),
      radius: 0.02 + ((i * 29) % 100) / 1000,
      phase: (i * 0.13) % 1,
      speed: 0.4 + ((i * 19) % 48) / 100,
      inRoundFlask: i >= 64,
    }))
  );
  const lastLcdRef = useRef({
    tempC: -1,
    rpm: -1,
    ph: -99,
    label: '',
    electroV: -1,
    electroA: -1,
    electroClosed: false,
    swTenths: -1,
    swRunning: false,
    geigerCpm: -999,
    oscAccum: 0,
  });
  const stopwatchSimRef = useRef({ elapsedSec: 0 });

  const gravityG = GRAVITY_PRESETS[gravityPlanet].g;

  const springEq = useMemo(
    () =>
      computeSpringEquilibrium({
        stiffness1NPerM: stiffness1,
        stiffness2NPerM: stiffness2,
        couplingMode,
        massKg,
        gravityMs2: gravityG,
      }),
    [stiffness1, stiffness2, couplingMode, massKg, gravityG]
  );

  const chemState = useMemo(
    () =>
      computeChemFlaskState(
        {
          experimentId: chemExperiment,
          acidType,
          indicator,
          acidVolMl: 25,
          acidConcM: 0.1,
          baseConcM: 0.1,
          addedReagentMl,
          temperatureC,
        },
        lang
      ),
    [chemExperiment, acidType, indicator, addedReagentMl, temperatureC, lang]
  );

  const opticsState = useMemo(
    () =>
      computeOpticsState({
        glassId: glassMaterial,
        wavelengthNm,
        incidenceDeg,
      }),
    [glassMaterial, wavelengthNm, incidenceDeg]
  );

  const electroState = useMemo(
    () =>
      computeElectrolysisState({
        circuitClosed,
        voltageV,
        resistanceOhms,
      }),
    [circuitClosed, voltageV, resistanceOhms]
  );

  const initialLangRef = useRef(lang);
  const langSyncStateRef = useRef({
    archiPrompt,
    archiSource,
    archiSpecPrompt: archiSpec?.prompt,
    lastDropOutcome,
    selectedElement,
    selectedMedium,
  });
  useEffect(() => {
    langSyncStateRef.current = {
      archiPrompt,
      archiSource,
      archiSpecPrompt: archiSpec?.prompt,
      lastDropOutcome,
      selectedElement,
      selectedMedium,
    };
  }, [archiPrompt, archiSource, archiSpec?.prompt, lastDropOutcome, selectedElement, selectedMedium]);

  // Keep Archi prompt, deterministic 3D spec, and element outcome synced when UI language changes
  useEffect(() => {
    const snap = langSyncStateRef.current;
    if (snap.archiPrompt === prevDefaultPromptRef.current) {
      setArchiPrompt(defaultArchiPrompt);
      if (snap.archiSource === 'deterministic') {
        setArchiSpec(buildDeterministicArchi3DExperiment(defaultArchiPrompt, lang));
      }
    } else if (snap.archiSource === 'deterministic' && snap.archiSpecPrompt) {
      const rebuilt = buildDeterministicArchi3DExperiment(snap.archiSpecPrompt, lang);
      if (rebuilt) setArchiSpec(rebuilt);
    }
    prevDefaultPromptRef.current = defaultArchiPrompt;

    if (snap.lastDropOutcome && snap.selectedElement) {
      setLastDropOutcome(simulateElementDrop(snap.selectedElement, snap.selectedMedium, lang));
    }
  }, [lang, defaultArchiPrompt]);

  const simConfigRef = useRef({
    stageMode,
    interactionMode,
    springEq,
    massKg,
    hookWeightsG,
    balanceWeightsG,
    balanceSampleMassG,
    gravityG,
    dampingNs,
    stiffness2,
    couplingMode,
    showForceVectors,
    chemState,
    addedReagentMl,
    temperatureC,
    autoDrip,
    stirrerRpm,
    centrifugeRpm,
    soundEnabled,
    laserEnabled,
    dispersionMode,
    glassMaterial,
    wavelengthNm,
    incidenceDeg,
    opticsState,
    circuitClosed,
    electroState,
    oscFreqHz,
    microscopeObjIdx,
    stopwatchRunning,
  });

  useEffect(() => {
    simConfigRef.current = {
      stageMode,
      interactionMode,
      springEq,
      massKg,
      hookWeightsG,
      balanceWeightsG,
      balanceSampleMassG,
      gravityG,
      dampingNs,
      stiffness2,
      couplingMode,
      showForceVectors,
      chemState,
      addedReagentMl,
      temperatureC,
      autoDrip,
      stirrerRpm,
      centrifugeRpm,
      soundEnabled,
      laserEnabled,
      dispersionMode,
      glassMaterial,
      wavelengthNm,
      incidenceDeg,
      opticsState,
      circuitClosed,
      electroState,
      oscFreqHz,
      microscopeObjIdx,
      stopwatchRunning,
    };
  }, [
    stageMode,
    interactionMode,
    springEq,
    massKg,
    hookWeightsG,
    balanceWeightsG,
    balanceSampleMassG,
    gravityG,
    dampingNs,
    stiffness2,
    couplingMode,
    showForceVectors,
    chemState,
    addedReagentMl,
    temperatureC,
    autoDrip,
    stirrerRpm,
    centrifugeRpm,
    soundEnabled,
    laserEnabled,
    dispersionMode,
    glassMaterial,
    wavelengthNm,
    incidenceDeg,
    opticsState,
    circuitClosed,
    electroState,
    oscFreqHz,
    microscopeObjIdx,
    stopwatchRunning,
  ]);

  // Keep live evaporation ref synced & gently boil off water above 68°C
  useEffect(() => {
    evaporationRef.current = evaporationPct;
  }, [evaporationPct]);

  useEffect(() => {
    if (stageMode !== 'bench' || temperatureC < 68) return;
    const ratePerSec = temperatureC >= 96 ? 3.8 : temperatureC >= 82 ? 1.8 : 0.7;
    const timer = window.setInterval(() => {
      setEvaporationPct((prev) => (prev >= 82 ? 82 : Number(Math.min(82, prev + ratePerSec * 0.45).toFixed(1))));
    }, 450);
    return () => window.clearInterval(timer);
  }, [stageMode, temperatureC]);

  // Swap visibility & mount Archi 3D scene smoothly whenever stageMode or archiSpec changes
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const handles = handlesRef.current;
    if (!scene || !renderer || !handles) return;

    if (archiInstanceRef.current) {
      scene.remove(archiInstanceRef.current.group);
      archiInstanceRef.current.dispose();
      archiInstanceRef.current = null;
    }

    if (stageMode === 'illustration') {
      handles.root.visible = false;
      return;
    }

    if (stageMode === 'bench') {
      handles.root.visible = true;
      const preset = handles.presets[cameraPreset];
      cameraTransitionRef.current = {
        active: true,
        pos: preset.pos.clone(),
        target: preset.target.clone(),
      };
    } else if (archiSpec) {
      handles.root.visible = false;
      const inst = buildArchi3DExperimentScene(archiSpec, renderer, lang);
      scene.add(inst.group);
      archiInstanceRef.current = inst;
      cameraTransitionRef.current = {
        active: true,
        pos: inst.cameraPos.clone(),
        target: inst.cameraTarget.clone(),
      };
    }
  }, [stageMode, archiSpec, cameraPreset, lang]);

  // Auto-drip timer for burette
  useEffect(() => {
    if (!autoDrip || stageMode !== 'bench') return;
    const id = window.setInterval(() => {
      setAddedReagentMl((prev) => {
        if (prev >= 45) {
          setAutoDrip(false);
          return 45;
        }
        dropAnimRef.current.active = true;
        dropAnimRef.current.y = 0.54;
        return Number((prev + 0.5).toFixed(1));
      });
    }, 650);
    return () => window.clearInterval(id);
  }, [autoDrip, stageMode]);

  const handlePluckSpring = useCallback(
    (impulseMs: number = 0.55) => {
      springSimRef.current.vMs += impulseMs;
      springSimRef.current.secondaryVMs += impulseMs * 0.85;
      playProceduralLabTone('pluck', soundEnabled);
    },
    [soundEnabled]
  );

  const returnWeightHomeMesh = useCallback((g: number) => {
    const item = handlesRef.current?.grabbables.find((x) => x.id === `cal-weight-${g}g`);
    if (item) {
      item.root.position.set(...item.homeLocalPos);
      item.root.rotation.y = item.homeRotY;
    }
  }, []);

  const handleAttachWeightToHook = useCallback(
    (g: number) => {
      setBalanceWeightsG((prev) => prev.filter((x) => x !== g));
      setHookWeightsG((prev) => {
        const next = prev.includes(g) ? prev : [...prev, g].sort((a, b) => a - b);
        const totalG = next.reduce((acc, w) => acc + w, 0);
        setMassKg(Math.max(0.05, totalG / 1000));
        return next;
      });
      returnWeightHomeMesh(g);
      springSimRef.current.vMs += 0.34;
      springSimRef.current.secondaryVMs += 0.24;
      playProceduralLabTone('pluck', simConfigRef.current.soundEnabled);
    },
    [returnWeightHomeMesh]
  );

  const handleToggleWeightOnHook = useCallback(
    (g: number) => {
      setBalanceWeightsG((prev) => prev.filter((x) => x !== g));
      setHookWeightsG((prev) => {
        const exists = prev.includes(g);
        const next = exists ? prev.filter((x) => x !== g) : [...prev, g].sort((a, b) => a - b);
        const totalG = next.reduce((acc, w) => acc + w, 0);
        setMassKg(totalG > 0 ? totalG / 1000 : 0.4);
        return next;
      });
      returnWeightHomeMesh(g);
      springSimRef.current.vMs += 0.32;
      springSimRef.current.secondaryVMs += 0.22;
      playProceduralLabTone('pluck', simConfigRef.current.soundEnabled);
    },
    [returnWeightHomeMesh]
  );

  const handleAttachWeightToBalance = useCallback(
    (g: number) => {
      setHookWeightsG((prev) => {
        if (!prev.includes(g)) return prev;
        const next = prev.filter((x) => x !== g);
        const totalG = next.reduce((acc, w) => acc + w, 0);
        setMassKg(totalG > 0 ? totalG / 1000 : 0.4);
        return next;
      });
      setBalanceWeightsG((prev) => (prev.includes(g) ? prev : [...prev, g].sort((a, b) => a - b)));
      returnWeightHomeMesh(g);
      playProceduralLabTone('drop', simConfigRef.current.soundEnabled);
    },
    [returnWeightHomeMesh]
  );

  const handleToggleWeightOnBalance = useCallback(
    (g: number) => {
      const alreadyOnBalance = balanceWeightsG.includes(g);
      if (alreadyOnBalance) {
        setBalanceWeightsG((prev) => prev.filter((x) => x !== g));
        returnWeightHomeMesh(g);
        playProceduralLabTone('check', simConfigRef.current.soundEnabled);
      } else {
        handleAttachWeightToBalance(g);
      }
    },
    [balanceWeightsG, handleAttachWeightToBalance, returnWeightHomeMesh]
  );

  const handleClearAllWeights = useCallback(() => {
    setHookWeightsG([]);
    setBalanceWeightsG([]);
    setWeightDropZone(null);
    CAL_WEIGHTS_G.forEach((g) => returnWeightHomeMesh(g));
    setMassKg(0.4);
    springSimRef.current.vMs += 0.22;
    playProceduralLabTone('check', simConfigRef.current.soundEnabled);
  }, [returnWeightHomeMesh]);

  const handleNewBalanceSample = useCallback(() => {
    // Possible sums achievable with subset of {50, 100, 250, 500} g
    const achievable = [50, 100, 150, 250, 300, 350, 400, 500, 550, 600, 650, 750, 800, 850, 900];
    const choices = achievable.filter((m) => m !== balanceSampleMassG);
    const next = choices[Math.floor(Math.random() * choices.length)] ?? 350;
    setBalanceSampleMassG(next);
    playProceduralLabTone('check', simConfigRef.current.soundEnabled);
  }, [balanceSampleMassG]);

  const handleRecordSnapshot = useCallback(() => {
    const extM = springEq.extensionMm / 1000;
    const kExp = extM > 0.0001 ? Number((springEq.weightForceN / extM).toFixed(1)) : null;
    const row: LabMeasurementRow = {
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      massG: Math.round(massKg * 1000),
      forceN: Number(springEq.weightForceN.toFixed(2)),
      extensionMm: Number(springEq.extensionMm.toFixed(1)),
      kEff: Number(springEq.effectiveK.toFixed(1)),
      kExp,
      periodS: Number(springEq.periodSeconds.toFixed(2)),
      gravityLabel: GRAVITY_PRESET_I18N[gravityPlanet][lang].label,
    };
    setMeasurementLog((prev) => [row, ...prev].slice(0, 18));
    setSavedReproBadge(null);
    playProceduralLabTone('check', simConfigRef.current.soundEnabled);
  }, [gravityPlanet, lang, massKg, springEq]);

  const handleSaveToScienceLab = useCallback(() => {
    const rows = measurementLog.length > 0
      ? measurementLog
      : [
          {
            id: 'live',
            massG: Math.round(massKg * 1000),
            forceN: Number(springEq.weightForceN.toFixed(2)),
            extensionMm: Number(springEq.extensionMm.toFixed(1)),
            kEff: Number(springEq.effectiveK.toFixed(1)),
            kExp:
              springEq.extensionMm > 0.1
                ? Number((springEq.weightForceN / (springEq.extensionMm / 1000)).toFixed(1))
                : null,
            periodS: Number(springEq.periodSeconds.toFixed(2)),
            gravityLabel: GRAVITY_PRESET_I18N[gravityPlanet][lang].label,
          },
        ];
    const avgK =
      rows.reduce((acc, r) => acc + (r.kExp ?? r.kEff), 0) / Math.max(1, rows.length);
    const saved = saveReproRecord({
      source: 'lab3d',
      scenarioId: `hooke_3d_${couplingMode}_${gravityPlanet}`,
      title: tr(
        `3D-опыт: Закон Гука (${rows.length} точ.)`,
        `3D туршилт: Гукийн хууль (${rows.length} хэмж.)`,
        `3D Lab: Hooke's Law (${rows.length} pts)`
      ),
      hypothesis: tr(
        'Удлинение пружины Δx прямо пропорционально приложенной силе тяжести F = m·g.',
        'Пүршний суналт Δx нь үйлчлэх хүндийн хүч F = m·g-д шууд пропорциональ.',
        'Spring extension Δx is directly proportional to applied gravitational force F = m·g.'
      ),
      method: tr(
        `Серия эталонных гирь (50/100/250/500 г), режим=${couplingMode}, g=${gravityG.toFixed(2)} м/с²`,
        `Жишиг туухайн цуваа (50/100/250/500 г), горим=${couplingMode}, g=${gravityG.toFixed(2)} м/с²`,
        `Calibration mass stack (50/100/250/500 g), mode=${couplingMode}, g=${gravityG.toFixed(2)} m/s²`
      ),
      parameters: {
        couplingMode,
        gravityMs2: Number(gravityG.toFixed(2)),
        stiffnessK1: stiffness1,
        stiffnessK2: stiffness2,
        pointsCount: rows.length,
        avgMassG: Math.round(rows.reduce((a, r) => a + r.massG, 0) / Math.max(1, rows.length)),
      },
      observationsCount: rows.length,
      formula: 'F = k_eff · Δx,  T = 2π·√(m / k_eff)',
      resultSummary: `k_avg = ${avgK.toFixed(1)} N/m (expected k_eff = ${springEq.effectiveK.toFixed(1)} N/m)`,
      verificationStatus: Math.abs(avgK - springEq.effectiveK) <= 1.5 ? 'verified' : 'partial',
    });
    setSavedReproBadge(saved.checksum);
    playProceduralLabTone('check', simConfigRef.current.soundEnabled);
  }, [couplingMode, gravityG, gravityPlanet, lang, massKg, measurementLog, springEq, stiffness1, stiffness2, tr]);

  const handleExportMeasurementsCsv = useCallback(() => {
    if (measurementLog.length === 0) return;
    const header = ['Mass_g', 'Force_N', 'Extension_mm', 'k_eff_N_per_m', 'k_exp_N_per_m', 'Period_s', 'Gravity'].join(',');
    const lines = measurementLog.map((r) =>
      [r.massG, r.forceN, r.extensionMm, r.kEff, r.kExp ?? '', r.periodS, r.gravityLabel].map(csvCell).join(',')
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bilimora-lab3d-hooke-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [measurementLog]);

  useEffect(() => {
    toggleWeightOnHookRef.current = handleToggleWeightOnHook;
    attachWeightToHookRef.current = handleAttachWeightToHook;
    attachWeightToBalanceRef.current = handleAttachWeightToBalance;
  }, [handleToggleWeightOnHook, handleAttachWeightToHook, handleAttachWeightToBalance]);

  const handleSelectCameraPreset = useCallback((preset: CameraPresetId) => {
    setStageMode('bench');
    setCameraPreset(preset);
    const handles = handlesRef.current;
    if (handles) {
      cameraTransitionRef.current = {
        active: true,
        pos: handles.presets[preset].pos.clone(),
        target: handles.presets[preset].target.clone(),
      };
    }
    if (preset === 'physics') setDockTab('physics');
    if (preset === 'chemistry' || preset === 'shelf') setDockTab('chemistry');
    if (preset === 'optics' || preset === 'electro') setDockTab('optics_electro');
  }, []);

  const handleManualDrop = useCallback(
    (deltaMl: number) => {
      setAddedReagentMl((prev) => Math.max(0, Math.min(45, Number((prev + deltaMl).toFixed(1)))));
      dropAnimRef.current.active = true;
      dropAnimRef.current.y = 0.54;
      playProceduralLabTone('drop', soundEnabled);
    },
    [soundEnabled]
  );

  const handleDropElementIntoFlask = useCallback(
    (el: PeriodicElement, mediumOverride?: ReactionMediumId) => {
      const med = mediumOverride ?? selectedMedium;
      if (mediumOverride && mediumOverride !== selectedMedium) {
        setSelectedMedium(mediumOverride);
      }
      setSelectedElement(el);
      const outcome = simulateElementDrop(el, med, lang);
      setLastDropOutcome(outcome);

      // Focus 3D camera onto chemistry flask & switch to bench mode
      setStageMode('bench');
      setDockTab('chemistry');
      setCameraPreset('chemistry');
      if (handlesRef.current) {
        cameraTransitionRef.current = {
          active: true,
          pos: handlesRef.current.presets.chemistry.pos.clone(),
          target: handlesRef.current.presets.chemistry.target.clone(),
        };
      }

      // Bump temperature subtly on exothermic spike
      if (outcome.deltaTempC > 0) {
        setTemperatureC((prev) =>
          Math.min(95, Math.round(prev + Math.min(28, outcome.deltaTempC * 0.45)))
        );
      }

      // Fire 3D projectile drop + splash + flame + precipitate FX
      const isAlkaliWater = el.category === 'alkali' && med === 'water';
      const fx = elementFxRef.current;
      fx.dropping = true;
      fx.dropY = 0.77;
      fx.sampleHex = el.cpkHex;
      fx.splashTimer = isAlkaliWater ? 1.05 : 0.85;
      fx.isAlkaliSkitter = isAlkaliWater;
      fx.skitterDuration = isAlkaliWater ? 4.8 : 0;
      fx.skitterTimer = 0;
      fx.skitterX = 0;
      fx.skitterZ = 0;
      fx.flameTimer = isAlkaliWater ? 5.2 : outcome.flameHex ? 4.2 : outcome.deltaTempC >= 35 ? 3.5 : 0;
      fx.flameHex = outcome.flameHex || '#F59E0B';
      fx.hasPrecipitate = Boolean(outcome.precipitateHex);
      fx.precipHex = outcome.precipitateHex || '#C2410C';
      fx.overrideLiquidHex = outcome.liquidHex;
      fx.overrideBubbleBoost = outcome.bubbleIntensity;
      fx.overrideVaporBoost = outcome.vaporIntensity;
      fx.overrideTimer = isAlkaliWater ? 11.5 : 9.0;
      precipSeedsRef.current.forEach((s) => {
        s.progress = 0;
      });

      playProceduralLabTone(outcome.spontaneous ? 'splash' : 'drop', soundEnabled);

      // Schedule virtual chemical explosion for alkali metals + water!
      const ex = explosionRef.current;
      if (isAlkaliWater) {
        const powerMap: Record<string, number> = {
          Li: 0.65,
          Na: 1.12,
          K: 1.42,
          Rb: 1.65,
          Cs: 1.9,
          Fr: 2.0,
        };
        const pwr = powerMap[el.symbol] || 1.15;
        ex.pendingDelay = el.symbol === 'Cs' || el.symbol === 'Fr' ? 0.52 : 0.72;
        ex.pendingIntensity = pwr;
        ex.pendingColorHex = outcome.flameHex || '#FACC15';
        ex.pendingDropletHex = outcome.liquidHex || '#EC4899';
        ex.secondPopDelay = el.symbol === 'Na' || el.symbol === 'K' || el.symbol === 'Rb' || el.symbol === 'Cs' || el.symbol === 'Fr' ? 1.55 : -1;
      } else if (outcome.deltaTempC >= 35 || (el.symbol === 'Mg' && med === 'hcl')) {
        ex.pendingDelay = 0.62;
        ex.pendingIntensity = 0.78;
        ex.pendingColorHex = outcome.flameHex || '#F59E0B';
        ex.pendingDropletHex = outcome.liquidHex || '#38BDF8';
        ex.secondPopDelay = -1;
      } else {
        ex.pendingDelay = -1;
        ex.secondPopDelay = -1;
      }

      onRecordSelfAttempt?.('Химия', `${el.symbol} + ${REACTION_MEDIA[med].formula}`);
    },
    [selectedMedium, soundEnabled, onRecordSelfAttempt, lang]
  );

  const handleQuickMixReaction = useCallback(
    (symbol: string, medium: ReactionMediumId) => {
      const el = PERIODIC_ELEMENTS.find((e) => e.symbol === symbol);
      if (!el) return;
      handleDropElementIntoFlask(el, medium);
    },
    [handleDropElementIntoFlask]
  );

  // Synchronize 3D Lab workbench when launched from a FIPI exam task
  const appliedLabPresetTokenRef = useRef<number | null>(null);
  useEffect(() => {
    if (!labPreset || appliedLabPresetTokenRef.current === labPreset.token) return;
    appliedLabPresetTokenRef.current = labPreset.token;

    setStageMode('bench');
    setDockCollapsed(false);
    setDockTab(labPreset.dockTab);
    handleSelectCameraPreset(labPreset.cameraPreset);

    if (typeof labPreset.massKg === 'number') setMassKg(labPreset.massKg);
    if (typeof labPreset.stiffness1 === 'number') setStiffness1(labPreset.stiffness1);
    if (labPreset.gravityPlanet) setGravityPlanet(labPreset.gravityPlanet);
    if (typeof labPreset.voltageV === 'number') setVoltageV(labPreset.voltageV);
    if (typeof labPreset.resistanceOhms === 'number') setResistanceOhms(labPreset.resistanceOhms);
    if (typeof labPreset.circuitClosed === 'boolean') setCircuitClosed(labPreset.circuitClosed);
    if (labPreset.glassMaterial) {
      setLaserEnabled(true);
      setGlassMaterial(labPreset.glassMaterial);
    }
    if (labPreset.chemExperiment) setChemExperiment(labPreset.chemExperiment);
    if (labPreset.selectedMedium) setSelectedMedium(labPreset.selectedMedium);
    if (typeof labPreset.temperatureC === 'number') setTemperatureC(labPreset.temperatureC);

    if (labPreset.cameraPreset === 'physics') {
      handlePluckSpring(0.38);
    }
    if (labPreset.elementSymbol) {
      const el = PERIODIC_ELEMENTS.find((e) => e.symbol === labPreset.elementSymbol);
      if (el) {
        handleDropElementIntoFlask(el, labPreset.selectedMedium);
      }
    }
  }, [labPreset, handleSelectCameraPreset, handlePluckSpring, handleDropElementIntoFlask]);

  const applyBlastShockwave = useCallback((intensity: number = 1.35) => {
    const handles = handlesRef.current;
    if (!handles) return;
    handles.erlenFlaskGroup.getWorldPosition(_vecC);
    const ox = _vecC.x;
    const oz = _vecC.z;
    const physMap = vesselPhysicsRef.current;

    for (let i = 0; i < handles.grabbables.length; i++) {
      const item = handles.grabbables[i];
      let st = physMap.get(item.id);
      if (!st) {
        st = {
          vx: 0,
          vz: 0,
          vy: 0,
          yOff: 0,
          rotVel: 0,
          tiltX: 0,
          tiltZ: 0,
          tiltVelX: 0,
          tiltVelZ: 0,
          radius: getVesselRadius(item.id),
          mass: getVesselMass(item.id),
          movable: !ANCHORED_RIG_IDS.has(item.id),
        };
        physMap.set(item.id, st);
      }
      if (!st.movable || item.id === 'erlenmeyer-flask') {
        if (item.id === 'erlenmeyer-flask') {
          st.vy = Math.max(st.vy, 1.35 * Math.min(1.5, intensity));
          st.tiltVelX += (Math.random() - 0.5) * 4.5 * intensity;
          st.tiltVelZ += (Math.random() - 0.5) * 4.5 * intensity;
        }
        continue;
      }
      item.root.getWorldPosition(_vecD);
      let dx = _vecD.x - ox;
      let dz = _vecD.z - oz;
      let dist = Math.hypot(dx, dz);
      if (dist < 0.04) {
        const ang = (i * 2.39996) % (Math.PI * 2);
        dx = Math.cos(ang);
        dz = Math.sin(ang);
        dist = 0.25;
      }
      const nx = dx / dist;
      const nz = dz / dist;
      const falloff = intensity * 1.95 / (0.42 + dist * dist * 0.65);
      const impulse = Math.min(4.2, falloff / st.mass);
      st.vx += nx * impulse;
      st.vz += nz * impulse;
      st.vy = Math.max(st.vy, Math.min(2.6, 0.55 + impulse * 0.55));
      st.rotVel += (Math.random() - 0.5) * impulse * 3.8;
      st.tiltVelX += nz * impulse * 3.4;
      st.tiltVelZ -= nx * impulse * 3.4;
    }
  }, []);

  const applyBlastShockwaveRef = useRef(applyBlastShockwave);
  useEffect(() => {
    applyBlastShockwaveRef.current = applyBlastShockwave;
  }, [applyBlastShockwave]);

  const handleTriggerExplosion = useCallback(
    (intensity: number = 1.35, colorHex: string = '#FACC15', dropletHex: string = '#EC4899', chain: boolean = false) => {
      setStageMode('bench');
      setDockTab('chemistry');
      setCameraPreset('chemistry');
      if (handlesRef.current) {
        cameraTransitionRef.current = {
          active: true,
          pos: handlesRef.current.presets.chemistry.pos.clone(),
          target: handlesRef.current.presets.chemistry.target.clone(),
        };
      }
      const ex = explosionRef.current;
      ex.active = true;
      ex.elapsed = 0;
      ex.duration = 2.65;
      ex.intensity = intensity;
      ex.colorHex = colorHex;
      ex.dropletHex = dropletHex;
      ex.pendingDelay = -1;
      ex.pendingIntensity = intensity * 1.1;
      ex.pendingColorHex = colorHex;
      ex.pendingDropletHex = dropletHex;
      ex.secondPopDelay = chain ? 0.88 : -1;
      ex.shakeTimer = chain ? 0.95 : 0.68;
      ex.shakeAmp = 0.06 * Math.min(1.65, intensity);
      const fx = elementFxRef.current;
      fx.overrideLiquidHex = dropletHex;
      fx.overrideBubbleBoost = 1.0;
      fx.overrideVaporBoost = 1.0;
      fx.overrideTimer = 10.5;
      fx.flameTimer = Math.max(fx.flameTimer, 3.2);
      fx.flameHex = colorHex;
      setTemperatureC((prev) => Math.min(100, Math.max(prev, 78)));
      setEvaporationPct((prev) => Math.min(82, prev + 12));
      applyBlastShockwave(intensity);
      playProceduralLabTone('explosion', soundEnabled);
    },
    [soundEnabled, applyBlastShockwave]
  );

  const handleTriggerEvaporation = useCallback(() => {
    setStageMode('bench');
    setDockTab('chemistry');
    setTemperatureC(100);
    setStirrerRpm((prev) => Math.max(prev, 680));
    const fx = elementFxRef.current;
    fx.overrideBubbleBoost = 1.0;
    fx.overrideVaporBoost = 1.0;
    fx.overrideTimer = 14.0;
    setEvaporationPct((prev) => Math.min(82, Math.max(prev + 10, 14)));
    playProceduralLabTone('splash', soundEnabled);
  }, [soundEnabled]);

  const handleTriggerFoamFountain = useCallback(() => {
    setStageMode('bench');
    setDockTab('chemistry');
    setTemperatureC(86);
    setEvaporationPct((prev) => Math.min(82, prev + 8));
    const fx = elementFxRef.current;
    fx.overrideLiquidHex = '#F472B6';
    fx.overrideBubbleBoost = 1.0;
    fx.overrideVaporBoost = 1.0;
    fx.overrideTimer = 12.0;
    fx.flameTimer = 2.1;
    fx.flameHex = '#F9A8D4';
    fx.splashTimer = 0.85;
    applyBlastShockwave(0.68);
    playProceduralLabTone('splash', soundEnabled);
  }, [soundEnabled, applyBlastShockwave]);

  const handleTriggerThermite = useCallback(() => {
    setStageMode('bench');
    setDockTab('chemistry');
    setTemperatureC(100);
    const fx = elementFxRef.current;
    fx.overrideLiquidHex = '#EA580C';
    fx.overrideBubbleBoost = 1.0;
    fx.overrideVaporBoost = 1.0;
    fx.overrideTimer = 11.0;
    fx.flameTimer = 5.4;
    fx.flameHex = '#FEF08A';
    fx.hasPrecipitate = true;
    fx.precipHex = '#9A3412';
    handleTriggerExplosion(1.18, '#FEF08A', '#FB923C', false);
  }, [handleTriggerExplosion]);

  const handleRefillFlask = useCallback(() => {
    setEvaporationPct(0);
    setTemperatureC(25);
    setAddedReagentMl(12.5);
    elementFxRef.current.overrideTimer = 0;
    elementFxRef.current.flameTimer = 0;
    playProceduralLabTone('drop', soundEnabled);
  }, [soundEnabled]);

  const handleGenerateIllustration = useCallback(
    async (
      overridePrompt?: string,
      overrideStyle?: IllustrationStyle,
      overrideAspect?: IllustrationAspect
    ) => {
      const q = (overridePrompt ?? archiPrompt).trim();
      if (q.length < 2) return;
      const styleToUse = overrideStyle ?? illustrationStyle;
      const aspectToUse = overrideAspect ?? illustrationAspect;

      setArchiPrompt(q);
      if (overrideStyle) setIllustrationStyle(overrideStyle);
      if (overrideAspect) setIllustrationAspect(overrideAspect);
      setStageMode('illustration');
      setIllustrationError(null);
      setIllustrationLoading(true);

      illustrationAbortRef.current?.abort();
      const controller = new AbortController();
      illustrationAbortRef.current = controller;

      try {
        const data = await apiFetch<{
          imageDataUrl?: string;
          caption?: string;
          prompt?: string;
          aspectRatio?: IllustrationAspect;
        }>('/api/draw', {
          method: 'POST',
          timeoutMs: 90_000,
          signal: controller.signal,
          body: {
            prompt: q,
            aspectRatio: aspectToUse,
            style: styleToUse,
            lang,
          },
        });

        if (!data?.imageDataUrl) {
          throw new Error('EMPTY_IMAGE');
        }

        setIllustrationResult({
          imageDataUrl: data.imageDataUrl,
          caption: data.caption || q,
          prompt: q,
          style: styleToUse,
          aspectRatio: data.aspectRatio || aspectToUse,
        });
        onRecordSelfAttempt?.('Иллюстрация по тексту', q);
      } catch (err: any) {
        if (err?.name === 'AbortError' || err?.code === 'TIMEOUT') {
          if (err?.code === 'TIMEOUT') {
            setIllustrationError(
              tr(
                'Генерация иллюстрации заняла слишком много времени. Попробуйте ещё раз.',
                'Зураг үүсгэх хугацаа хэтэрлээ. Дахин оролдоно уу.',
                'Illustration generation timed out. Please try again.'
              )
            );
          }
          return;
        }
        if (err?.status === 401) {
          setIllustrationError(
            tr(
              'Войдите в аккаунт (через Google или Email), чтобы создавать иллюстрации, затем нажмите «Повторить».',
              'Зураг бүтээхийн тулд бүртгэлээрээ (Google эсвэл Email) нэвтэрч ороод «Дахин оролдох» дарна уу.',
              'Sign in (with Google or Email) to generate illustrations, then click Retry.'
            )
          );
          return;
        }
        const rawMsg = String(err?.message || '');
        const cleanMsg = /(?:api[-\s]?ключ|биллинг|secrets|gemini_api_key|EMPTY_IMAGE)/i.test(rawMsg)
          ? tr(
              'Не удалось создать иллюстрацию прямо сейчас. Уточните описание и попробуйте снова.',
              'Яг одоо зураг үүсгэж чадсангүй. Тайлбараа тодруулаад дахин оролдоно уу.',
              'Could not generate the illustration right now. Please refine the description and try again.'
            )
          : rawMsg ||
            tr(
              'Не удалось создать иллюстрацию. Попробуйте снова.',
              'Зураг үүсгэж чадсангүй. Дахин оролдоно уу.',
              'Could not create the illustration. Please try again.'
            );
        setIllustrationError(cleanMsg);
      } finally {
        if (illustrationAbortRef.current === controller) {
          illustrationAbortRef.current = null;
        }
        setIllustrationLoading(false);
      }
    },
    [archiPrompt, illustrationStyle, illustrationAspect, lang, onRecordSelfAttempt, tr]
  );

  const handleDownloadIllustration = useCallback(() => {
    if (!illustrationResult?.imageDataUrl) return;
    const src = illustrationResult.imageDataUrl;
    const fileStamp = Date.now();
    if (!src.startsWith('data:image/svg+xml')) {
      const link = document.createElement('a');
      link.href = src;
      link.download = `bilimora-illustration-${fileStamp}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }

    const img = new Image();
    img.onload = () => {
      try {
        const w = Math.max(img.naturalWidth || 1280, 640);
        const h = Math.max(img.naturalHeight || 720, 480);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('NO_2D');
        ctx.drawImage(img, 0, 0, w, h);
        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `bilimora-illustration-${fileStamp}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
      } catch {
        const link = document.createElement('a');
        link.href = src;
        link.download = `bilimora-illustration-${fileStamp}.svg`;
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
    };
    img.onerror = () => {
      const link = document.createElement('a');
      link.href = src;
      link.download = `bilimora-illustration-${fileStamp}.svg`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    };
    img.src = src;
  }, [illustrationResult]);

  const handleRunArchi3D = useCallback(
    async (
      overridePrompt?: string,
      modeHint: 'auto' | 'force_3d' | 'force_illustration' = 'auto'
    ) => {
      const q = (overridePrompt ?? archiPrompt).trim();
      if (q.length < 2) return;
      setArchiPrompt(q);

      if (
        modeHint === 'force_illustration' ||
        (modeHint === 'auto' &&
          (stageMode === 'illustration' || shouldRoutePromptToIllustration(q, lang)))
      ) {
        await handleGenerateIllustration(q);
        return;
      }

      // Direct chemistry mixing triggers route straight into the interactive 3D flask
      const ql = q.toLowerCase();
      if (/(натрий|натри|\bna\b|sodium).*(вод|ус|h2o|h₂o)|(смешай|брось|опусти|холь|дусаа|drop|mix).*(натрий|натри|\bna\b|sodium)/i.test(ql)) {
        handleQuickMixReaction('Na', 'water');
        return;
      }
      if (/(калий|кали|\bk\b|potassium).*(вод|ус|h2o|h₂o)/i.test(ql)) {
        handleQuickMixReaction('K', 'water');
        return;
      }
      if (/(цезий|цези|\bcs\b|cesium).*(вод|ус|h2o|h₂o)/i.test(ql)) {
        handleQuickMixReaction('Cs', 'water');
        return;
      }
      if (/(взрыв|взорв|бабах|детонац|дэлбэр|дэлбэл|boom|explode)/i.test(ql)) {
        handleQuickMixReaction('Na', 'water');
        return;
      }
      if (/(желез|төмөр|\bfe\b|iron).*(купорос|cuso4|медь|зэс|copper)/i.test(ql)) {
        handleQuickMixReaction('Fe', 'cuso4');
        return;
      }
      if (/(магний|магни|\bmg\b|magnesium).*(кислот|хүчил|acid|hcl)/i.test(ql)) {
        handleQuickMixReaction('Mg', 'hcl');
        return;
      }

      setArchiLoading(true);
      setStageMode('archi_3d');

      // Show instant deterministic preview while contacting API
      const localSpec = buildDeterministicArchi3DExperiment(q, lang);
      if (localSpec) {
        setArchiSpec(localSpec);
        setArchiSource('deterministic');
        setArchiLoading(false);
        onRecordSelfAttempt?.('3D-эксперимент Архи', localSpec.title);
        return;
      }

      try {
        const data = await apiFetch<{ spec?: Archi3DSimSpec; source?: 'deterministic' | 'ai' | 'fallback' }>(
          '/api/lab3d/experiment',
          {
            method: 'POST',
            body: { prompt: q },
            skipAuthPrompt: true,
          }
        );
        if (data?.spec) {
          setArchiSpec(data.spec);
          setArchiSource(data.source || 'ai');
          onRecordSelfAttempt?.('3D-эксперимент Архи', data.spec.title);
        }
      } catch {
        const fallback = buildDeterministicArchi3DExperiment(defaultArchiPrompt, lang);
        if (fallback) {
          setArchiSpec({ ...fallback, prompt: q });
          setArchiSource('fallback');
        }
      } finally {
        setArchiLoading(false);
      }
    },
    [
      archiPrompt,
      stageMode,
      handleGenerateIllustration,
      handleQuickMixReaction,
      onRecordSelfAttempt,
      lang,
      defaultArchiPrompt,
    ]
  );

  const willGenerateIllustration =
    stageMode === 'illustration' || shouldRoutePromptToIllustration(archiPrompt, lang);

  useEffect(() => {
    activePartIdsRef.current = {
      selectedId: selectedPartId,
      carriedId: carriedPartId,
    };
  }, [selectedPartId, carriedPartId]);

  const handleDropElementRef = useRef(handleQuickMixReaction);
  useEffect(() => {
    handleDropElementRef.current = handleQuickMixReaction;
  }, [handleQuickMixReaction]);

  const handleRotatePart = useCallback((deltaRad: number) => {
    const handles = handlesRef.current;
    const targetId = activePartIdsRef.current.carriedId || activePartIdsRef.current.selectedId;
    if (!handles || !targetId) return;
    const item = handles.grabbables.find((g) => g.id === targetId);
    if (item) {
      item.root.rotation.y += deltaRad;
      playProceduralLabTone('drop', simConfigRef.current.soundEnabled);
    }
  }, []);

  const handleResetPart = useCallback((partId?: string | null) => {
    const handles = handlesRef.current;
    const targetId = partId ?? activePartIdsRef.current.selectedId;
    if (!handles || !targetId) return;
    const wG = parseCalWeightG(targetId);
    if (wG !== null) {
      setHookWeightsG((prev) => {
        if (!prev.includes(wG)) return prev;
        const next = prev.filter((x) => x !== wG);
        const totalG = next.reduce((acc, w) => acc + w, 0);
        setMassKg(totalG > 0 ? totalG / 1000 : 0.4);
        return next;
      });
      setBalanceWeightsG((prev) => prev.filter((x) => x !== wG));
    }
    const item = handles.grabbables.find((g) => g.id === targetId);
    if (item) {
      item.root.position.set(...item.homeLocalPos);
      item.root.rotation.set(0, item.homeRotY, 0);
      const st = vesselPhysicsRef.current.get(item.id);
      if (st) {
        st.vx = 0; st.vz = 0; st.vy = 0; st.yOff = 0;
        st.rotVel = 0; st.tiltX = 0; st.tiltZ = 0; st.tiltVelX = 0; st.tiltVelZ = 0;
      }
      playProceduralLabTone('check', simConfigRef.current.soundEnabled);
    }
  }, []);

  const handleResetAllParts = useCallback(() => {
    const handles = handlesRef.current;
    if (!handles) return;
    for (let i = 0; i < handles.grabbables.length; i++) {
      const g = handles.grabbables[i];
      g.root.position.set(...g.homeLocalPos);
      g.root.rotation.set(0, g.homeRotY, 0);
      const st = vesselPhysicsRef.current.get(g.id);
      if (st) {
        st.vx = 0; st.vz = 0; st.vy = 0; st.yOff = 0;
        st.rotVel = 0; st.tiltX = 0; st.tiltZ = 0; st.tiltVelX = 0; st.tiltVelZ = 0;
      }
    }
    setHookWeightsG([]);
    setBalanceWeightsG([]);
    setWeightDropZone(null);
    setSelectedPartId(null);
    setCarriedPartId(null);
    setReagentDropReady(null);
    setEvaporationPct(0);
    playProceduralLabTone('check', simConfigRef.current.soundEnabled);
  }, []);

  const handleSelectPartFromCatalog = useCallback((partId: string) => {
    setStageMode('bench');
    setSelectedPartId(partId);
    setInteractionMode('grab');
    const item = handlesRef.current?.grabbables.find((g) => g.id === partId);
    if (item) {
      item.root.getWorldPosition(_vecA);
      cameraTransitionRef.current = {
        active: true,
        pos: new THREE.Vector3(_vecA.x + 0.35, Math.max(1.55, _vecA.y + 0.72), _vecA.z + 1.35),
        target: new THREE.Vector3(_vecA.x, _vecA.y + 0.14, _vecA.z),
      };
    }
    playProceduralLabTone('drop', simConfigRef.current.soundEnabled);
  }, []);

  const activeBenchPart = useMemo(() => {
    const activeId = carriedPartId || selectedPartId;
    if (!activeId) return null;
    return labParts.find((g) => g.id === activeId) || null;
  }, [carriedPartId, selectedPartId, labParts]);

  // Keyboard shortcuts: 'H' dock toggle, 'Q'/'E' rotate selected part ±45°, 'R' reset selected part, 'Esc' deselect
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName || '')) return;
      if (typeof e.key !== 'string') return;
      const k = e.key.toLowerCase();
      if (k === 'h') {
        setDockCollapsed((prev) => !prev);
      } else if (k === 'e') {
        handleRotatePart(Math.PI / 4);
      } else if (k === 'q') {
        handleRotatePart(-Math.PI / 4);
      } else if (k === 'r') {
        handleResetPart();
      } else if (k === 'escape') {
        setSelectedPartId(null);
        setCarriedPartId(null);
        dragRef.current = null;
        if (controlsRef.current) controlsRef.current.enabled = true;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRotatePart, handleResetPart]);

  // Initialize Three.js Studio Scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createShivaStudioRenderer(container);
    if (!studio) {
      setWebglErrorKind('no_webgl');
      return;
    }

    const { renderer, isSoftwareGl, envMap, cleanupEnv, kernel } = studio;
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1019);
    scene.fog = new THREE.FogExp2(0x0b1019, 0.042);
    if (envMap) scene.environment = envMap;
    sceneRef.current = scene;

    const width = Math.max(container.clientWidth || 720, 320);
    const height = Math.max(container.clientHeight || 540, 320);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0.0, 2.74, 5.72);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.0, 1.38, -0.05);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.25;
    controls.maxDistance = 9.8;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.update();
    controlsRef.current = controls;

    const onControlsStart = () => {
      cameraTransitionRef.current.active = false;
    };
    controls.addEventListener('start', onControlsStart);

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.25);
    keyLight.position.set(4.0, 6.8, 4.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.1);
    rimLight.position.set(-4.4, 3.8, -3.6);
    scene.add(rimLight);

    const handles = buildPhysicsChemistryLabScene(scene, renderer, isSoftwareGl, initialLangRef.current);
    handlesRef.current = handles;
    setLabParts(
      handles.grabbables.map((g) => ({
        id: g.id,
        category: g.category,
        reagentSymbol: g.reagentSymbol,
        names: g.names,
      }))
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycast click & 3D grab-move-place across all 47 discrete laboratory apparatus parts
    const clickableTargets = [
      handles.clickableWeightMesh,
      handles.clickableSwitchMesh,
      handles.clickablePrismMesh,
      handles.clickableMicroscopeMesh,
      handles.clickableStopwatchMesh,
    ];
    const grabbableTargets = handles.grabbables.flatMap((g) => g.hitTargets);
    const grabbableById = new Map<string, LabGrabbableItem>();
    handles.grabbables.forEach((g) => grabbableById.set(g.id, g));

    const computeSurfaceWorldY = (item: LabGrabbableItem, worldX: number, worldZ: number): number => {
      const restOff = getPartRestOffset(item.id);
      if (Math.abs(worldX) <= 3.38 && worldZ <= -0.94 && worldZ >= -1.36) {
        return handles.benchY + 1.041 + restOff;
      }
      if (item.id === 'erlenmeyer-flask') {
        handles.erlenFlaskGroup.parent?.getWorldPosition(_vecB);
        if (Math.hypot(worldX - _vecB.x, worldZ - (_vecB.z - 0.02)) <= 0.24) {
          return _vecB.y + 0.128;
        }
      }
      if (item.id === 'round-boiling-flask') {
        handles.roundFlaskGroup.parent?.getWorldPosition(_vecB);
        if (Math.hypot(worldX - _vecB.x, worldZ - _vecB.z) <= 0.22) {
          return _vecB.y + 0.265;
        }
      }
      return handles.benchY + restOff;
    };

    const updateNdc = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, camera);
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (simConfigRef.current.stageMode !== 'bench') return;
      updateNdc(ev);

      // Interactive apparatus clicks (Spring weight, Knife Switch, Prism, Microscope, Stopwatch)
      const hits = _raycaster.intersectObjects(clickableTargets, false);
      if (hits.length > 0 && simConfigRef.current.interactionMode !== 'grab') {
        const hitObj = hits[0].object;
        const kind = hitObj.userData?.interactiveType as string | undefined;
        if (hitObj === handles.clickableWeightMesh) {
          springSimRef.current.vMs += 0.62;
          springSimRef.current.secondaryVMs += 0.48;
          playProceduralLabTone('pluck', simConfigRef.current.soundEnabled);
          return;
        } else if (kind === 'switch') {
          setCircuitClosed((prev) => !prev);
          playProceduralLabTone('check', simConfigRef.current.soundEnabled);
          return;
        } else if (kind === 'prism') {
          setDispersionMode((prev) => (prev === 'white' ? 'mono' : 'white'));
          playProceduralLabTone('drop', simConfigRef.current.soundEnabled);
          return;
        } else if (kind === 'microscope') {
          setMicroscopeObjIdx((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
          playProceduralLabTone('drop', simConfigRef.current.soundEnabled);
          return;
        } else if (kind === 'stopwatch') {
          setStopwatchRunning((prev) => !prev);
          playProceduralLabTone('check', simConfigRef.current.soundEnabled);
          return;
        }
      }

      // Direct touch/grab on EVERY movable lab vessel/tool (empty space orbits camera smoothly!)
      const isForceGrab = simConfigRef.current.interactionMode === 'grab' || ev.shiftKey;
      const gHits = _raycaster.intersectObjects(grabbableTargets, false);
      if (gHits.length > 0) {
        const hitMesh = gHits[0].object;
        const gid = hitMesh.userData?.grabbableId as string | undefined;
        const item = gid ? grabbableById.get(gid) : undefined;
        if (item && item.root.parent) {
          const canGrabDirectly = isForceGrab || !ANCHORED_RIG_IDS.has(item.id);
          if (canGrabDirectly) {
            controls.enabled = false;
            cameraTransitionRef.current.active = false;
            item.root.getWorldPosition(_vecA);
            _dragPlane.constant = -_vecA.y;
            let offX = 0;
            let offZ = 0;
            if (_raycaster.ray.intersectPlane(_dragPlane, _planeHit)) {
              offX = _vecA.x - _planeHit.x;
              offZ = _vecA.z - _planeHit.z;
            }
            const baseWorldY = computeSurfaceWorldY(item, _vecA.x, _vecA.z);
            const carryWorldY = Math.max(baseWorldY, _vecA.y) + item.liftOffset;
            _localHit.set(_vecA.x, carryWorldY, _vecA.z);
            item.root.parent.worldToLocal(_localHit);
            item.root.position.copy(_localHit);

            const st = vesselPhysicsRef.current.get(item.id);
            if (st) {
              st.vx = 0; st.vz = 0; st.vy = 0; st.yOff = 0;
              st.tiltVelX = (Math.random() - 0.5) * 1.4;
              st.tiltVelZ = (Math.random() - 0.5) * 1.4;
            }

            dragRef.current = {
              item,
              grabOffsetX: offX,
              grabOffsetZ: offZ,
              dropWorldY: baseWorldY,
            };
            dragMotionRef.current = {
              lastX: _vecA.x,
              lastZ: _vecA.z,
              vx: 0,
              vz: 0,
              active: true,
              downScreenX: ev.clientX,
              downScreenY: ev.clientY,
              moved: false,
            };
            setSelectedPartId(item.id);
            setCarriedPartId(item.id);
            playProceduralLabTone('pluck', simConfigRef.current.soundEnabled);
            return;
          } else {
            setSelectedPartId(item.id);
          }
        }
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || !drag.item.root.parent) return;
      if (Math.hypot(ev.clientX - dragMotionRef.current.downScreenX, ev.clientY - dragMotionRef.current.downScreenY) > 6) {
        dragMotionRef.current.moved = true;
      }
      updateNdc(ev);
      if (_raycaster.ray.intersectPlane(_dragPlane, _planeHit)) {
        const targetX = THREE.MathUtils.clamp(_planeHit.x + drag.grabOffsetX, -4.05, 4.05);
        const targetZ = THREE.MathUtils.clamp(_planeHit.z + drag.grabOffsetZ, -1.42, 1.42);
        const surfaceY = computeSurfaceWorldY(drag.item, targetX, targetZ);
        drag.dropWorldY = surfaceY;

        // Track drag velocity so dragged flask shoves neighboring vessels smoothly!
        dragMotionRef.current.vx = THREE.MathUtils.clamp((targetX - dragMotionRef.current.lastX) * 24, -4.5, 4.5);
        dragMotionRef.current.vz = THREE.MathUtils.clamp((targetZ - dragMotionRef.current.lastZ) * 24, -4.5, 4.5);
        dragMotionRef.current.lastX = targetX;
        dragMotionRef.current.lastZ = targetZ;

        if (drag.item.reagentSymbol) {
          handles.erlenFlaskGroup.getWorldPosition(_vecB);
          const distFlask = Math.hypot(targetX - _vecB.x, targetZ - _vecB.z);
          setReagentDropReady(distFlask <= 0.38 ? drag.item.reagentSymbol : null);
          setWeightDropZone(null);
        } else if (parseCalWeightG(drag.item.id) !== null) {
          setReagentDropReady(null);
          handles.dynamometerHookGroup.getWorldPosition(_vecB);
          const distHook = Math.hypot(targetX - _vecB.x, targetZ - _vecB.z);
          handles.balanceGroup.getWorldPosition(_vecB);
          const distBalance = Math.hypot(targetX - _vecB.x, targetZ - _vecB.z);
          if (distHook <= 0.5) {
            setWeightDropZone('hook');
          } else if (distBalance <= 0.44) {
            setWeightDropZone('balance');
          } else {
            setWeightDropZone(null);
          }
        } else {
          setReagentDropReady(null);
          setWeightDropZone(null);
        }

        const carryWorldY = surfaceY + drag.item.liftOffset;
        _localHit.set(targetX, carryWorldY, targetZ);
        drag.item.root.parent.worldToLocal(_localHit);
        drag.item.root.position.copy(_localHit);
      }
    };

    const finishDrag = () => {
      const drag = dragRef.current;
      if (!drag) return;
      const wasClickOnly = !dragMotionRef.current.moved;
      const releaseVx = dragMotionRef.current.vx;
      const releaseVz = dragMotionRef.current.vz;
      dragMotionRef.current.active = false;

      if (drag.item.root.parent) {
        drag.item.root.getWorldPosition(_vecA);
        let finalX = _vecA.x;
        const finalZ = _vecA.z;
        let finalY = drag.dropWorldY;

        const calG = parseCalWeightG(drag.item.id);
        let snappedWeight = false;
        if (calG !== null) {
          if (wasClickOnly) {
            toggleWeightOnHookRef.current(calG);
            snappedWeight = true;
          } else {
            handles.dynamometerHookGroup.getWorldPosition(_vecB);
            const distHook = Math.hypot(finalX - _vecB.x, finalZ - _vecB.z);
            handles.balanceGroup.getWorldPosition(_vecB);
            const distBalance = Math.hypot(finalX - _vecB.x, finalZ - _vecB.z);
            if (distHook <= 0.5) {
              attachWeightToHookRef.current(calG);
              snappedWeight = true;
            } else if (distBalance <= 0.44) {
              attachWeightToBalanceRef.current(calG);
              snappedWeight = true;
            }
          }
        } else if (drag.item.reagentSymbol) {
          handles.erlenFlaskGroup.getWorldPosition(_vecB);
          const distFlask = Math.hypot(finalX - _vecB.x, finalZ - _vecB.z);
          if (distFlask <= 0.38) {
            handleDropElementRef.current(drag.item.reagentSymbol, 'water');
            if (distFlask < 0.24) {
              finalX = THREE.MathUtils.clamp(_vecB.x + 0.28, -4.05, 4.05);
              finalY = computeSurfaceWorldY(drag.item, finalX, finalZ);
            }
          }
        }

        if (!snappedWeight) {
          _localHit.set(finalX, finalY, finalZ);
          drag.item.root.parent.worldToLocal(_localHit);
          drag.item.root.position.copy(_localHit);
          const st = vesselPhysicsRef.current.get(drag.item.id);
          if (st && st.movable) {
            // Throw / slide momentum when tossed!
            st.vx = THREE.MathUtils.clamp(releaseVx * 0.55, -2.8, 2.8);
            st.vz = THREE.MathUtils.clamp(releaseVz * 0.55, -2.8, 2.8);
            st.tiltVelZ -= releaseVx * 0.65;
            st.tiltVelX += releaseVz * 0.65;
          }
        }
      }
      dragRef.current = null;
      controls.enabled = true;
      setCarriedPartId(null);
      setReagentDropReady(null);
      setWeightDropZone(null);
      playProceduralLabTone('drop', simConfigRef.current.soundEnabled);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown, { capture: true });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglErrorKind('context_lost');
    };
    const onContextRestored = () => setWebglErrorKind(null);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let resizeRafId = 0;
    let lastObservedW = 0;
    let lastObservedH = 0;
    const resizeObserver = new ResizeObserver((entries) => {
      const lastEntry = entries[entries.length - 1];
      if (!lastEntry) return;
      const cw = Math.round(Math.max(lastEntry.contentRect.width, 320));
      const ch = Math.round(Math.max(lastEntry.contentRect.height, 320));
      if (cw === lastObservedW && ch === lastObservedH) return;
      lastObservedW = cw;
      lastObservedH = ch;
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        if (destroyed) return;
        camera.aspect = cw / ch;
        camera.updateProjectionMatrix();
        renderer.setSize(cw, ch);
      });
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let timerId = 0;
    let isTimeoutTimer = false;
    let destroyed = false;
    let hudSyncAccum = 0;

    const tick = () => {
      if (destroyed) return;
      const dt = Math.min(clock.getDelta(), 0.045);
      const elapsed = clock.getElapsedTime();
      const cfg = simConfigRef.current;

      // Remove previous frame's explosion recoil shake so OrbitControls never drifts
      const exShake = explosionRef.current;
      if (exShake.lastShakeX !== 0 || exShake.lastShakeY !== 0 || exShake.lastShakeZ !== 0) {
        camera.position.x -= exShake.lastShakeX;
        camera.position.y -= exShake.lastShakeY;
        camera.position.z -= exShake.lastShakeZ;
        exShake.lastShakeX = 0;
        exShake.lastShakeY = 0;
        exShake.lastShakeZ = 0;
      }

      // Smooth exponential camera preset transition
      if (cameraTransitionRef.current.active) {
        const target = cameraTransitionRef.current;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, target.pos.x, 5.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, target.pos.y, 5.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, target.pos.z, 5.2, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, target.target.x, 5.2, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, target.target.y, 5.2, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, target.target.z, 5.2, dt);
        if (camera.position.distanceTo(target.pos) < 0.02) {
          cameraTransitionRef.current.active = false;
        }
      }
      controls.update();

      // Apply damped explosion micro-shake after OrbitControls update
      if (exShake.shakeTimer > 0) {
        exShake.shakeTimer = Math.max(0, exShake.shakeTimer - dt);
        const decay = exShake.shakeTimer / 0.62;
        const amp = exShake.shakeAmp * decay * decay;
        exShake.lastShakeX = Math.sin(elapsed * 58) * amp;
        exShake.lastShakeY = Math.cos(elapsed * 67) * amp * 0.85;
        exShake.lastShakeZ = Math.sin(elapsed * 49 + 1.2) * amp * 0.6;
        camera.position.x += exShake.lastShakeX;
        camera.position.y += exShake.lastShakeY;
        camera.position.z += exShake.lastShakeZ;
      }

      if (cfg.stageMode === 'archi_3d' && archiInstanceRef.current) {
        archiInstanceRef.current.update(dt, elapsed);
      } else {
        // ---- ZONE A: PHYSICS RIG ----
        const pStep = stepDampedSpring(
          { xMeters: springSimRef.current.xMeters, vMs: springSimRef.current.vMs },
          {
            effectiveK: cfg.springEq.effectiveK,
            massKg: cfg.massKg,
            gravityMs2: cfg.gravityG,
            dampingNsPerM: cfg.dampingNs,
          },
          dt
        );
        springSimRef.current.xMeters = pStep.xMeters;
        springSimRef.current.vMs = pStep.vMs;

        const visualStretch = Math.min(0.42, pStep.xMeters * 1.45);
        const scaleY = (0.28 + visualStretch) / 0.28;
        handles.dynamometerSpring.scale.set(1 / Math.sqrt(scaleY), scaleY, 1 / Math.sqrt(scaleY));
        handles.dynamometerNeedleGroup.position.y = -0.088 - Math.min(0.36, (pStep.springForceN / 10) * 0.36);
        handles.dynamometerHookGroup.position.y = -0.56 - visualStretch;

        // Sync calibration weights between oak tray, spring hook stack, and analytical balance pan
        const hasStacked = cfg.hookWeightsG.length > 0;
        handles.primaryWeightGroup.visible = !hasStacked;
        if (!hasStacked) {
          const wScale = 0.68 + Math.min(1, cfg.massKg) * 0.58;
          handles.primaryWeightGroup.scale.setScalar(wScale);
        }

        let stackY = -0.02;
        const hookSorted = [...cfg.hookWeightsG].sort((a, b) => a - b);
        for (let wi = 0; wi < CAL_WEIGHTS_G.length; wi++) {
          const wg = CAL_WEIGHTS_G[wi];
          const onHook = hookSorted.includes(wg);
          const onBalance = cfg.balanceWeightsG.includes(wg);
          const trayMesh = handles.calWeightMeshes[wg];
          if (trayMesh) trayMesh.visible = !onHook && !onBalance;
          const balMesh = handles.balanceLeftPanWeights[wg];
          if (balMesh) balMesh.visible = onBalance;
          const hookMesh = handles.hookStackedWeights[wg];
          if (hookMesh && !onHook) hookMesh.visible = false;
        }
        for (let hi = 0; hi < hookSorted.length; hi++) {
          const wg = hookSorted[hi];
          const hookMesh = handles.hookStackedWeights[wg];
          if (hookMesh) {
            hookMesh.visible = true;
            hookMesh.position.set(0, stackY, 0);
            stackY -= CAL_WEIGHT_HEIGHT_MAP[wg] || 0.045;
          }
        }

        handles.gravityArrow.visible = cfg.showForceVectors;
        handles.elasticArrow.visible = cfg.showForceVectors;
        if (cfg.showForceVectors) {
          handles.gravityArrow.scale.set(1, Math.max(0.14, Math.min(0.55, (cfg.springEq.weightForceN / 12) * 0.5)), 1);
          handles.elasticArrow.scale.set(1, Math.max(0.14, Math.min(0.55, (pStep.springForceN / 12) * 0.5)), 1);
        }

        const secStep = stepDampedSpring(
          { xMeters: springSimRef.current.secondaryXMeters, vMs: springSimRef.current.secondaryVMs },
          {
            effectiveK: cfg.stiffness2,
            massKg: cfg.massKg,
            gravityMs2: cfg.gravityG,
            dampingNsPerM: cfg.dampingNs,
          },
          dt
        );
        springSimRef.current.secondaryXMeters = secStep.xMeters;
        springSimRef.current.secondaryVMs = secStep.vMs;
        const secStretch = Math.min(0.45, secStep.xMeters * 1.45);
        const secScaleY = (0.36 + secStretch) / 0.36;
        handles.secondarySpringMesh.scale.set(1 / Math.sqrt(secScaleY), secScaleY, 1 / Math.sqrt(secScaleY));
        handles.secondaryWeightGroup.position.y = -0.39 - secStretch;
        handles.couplingBadgeGroup.visible = cfg.couplingMode !== 'single';

        // Swinging Brass Pendulum (authentic period proportional to sqrt(g/L))
        const pendOmega = Math.sqrt(cfg.gravityG / 0.76);
        handles.pendulumArmGroup.rotation.z = Math.sin(elapsed * pendOmega) * 0.24;

        // Physically driven Analytical Balance beam (left pan = user calibration weights, right pan = mystery sample)
        const leftMassG = cfg.balanceWeightsG.reduce((acc, w) => acc + w, 0);
        const targetTilt = THREE.MathUtils.clamp(((leftMassG - cfg.balanceSampleMassG) / 250) * 0.22, -0.21, 0.21);
        balanceBeamTiltRef.current += (targetTilt - balanceBeamTiltRef.current) * (1 - Math.exp(-5.5 * dt));
        handles.balanceBeamGroup.rotation.z = balanceBeamTiltRef.current + Math.sin(elapsed * 2.1) * 0.004;

        // ---- ZONE B: CHEMISTRY RIG & ELEMENT DROP FX ----
        const fx = elementFxRef.current;
        if (fx.overrideTimer > 0) {
          fx.overrideTimer = Math.max(0, fx.overrideTimer - dt);
        }

        const targetLiqHex =
          fx.overrideTimer > 0 && fx.overrideLiquidHex
            ? fx.overrideLiquidHex
            : cfg.chemState.solutionHex;
        _targetLiquidColor.set(targetLiqHex);
        handles.erlenmeyerLiquidMat.color.lerp(_targetLiquidColor, 1 - Math.exp(-5.5 * dt));

        _targetRoundColor.set(cfg.chemState.secondaryFlaskHex);
        handles.roundFlaskLiquidMat.color.lerp(_targetRoundColor, 1 - Math.exp(-4 * dt));

        const evapFactor = Math.max(0.22, 1 - evaporationRef.current * 0.0085);
        const liqScaleY = (0.65 + cfg.chemState.fillFraction * 0.62) * evapFactor;
        handles.erlenmeyerLiquid.scale.set(
          1 - cfg.chemState.fillFraction * 0.14,
          liqScaleY,
          1 - cfg.chemState.fillFraction * 0.14
        );
        handles.erlenmeyerLiquid.position.y = 0.092 * liqScaleY;
        handles.erlenmeyerMeniscus.position.y = 0.184 * liqScaleY;

        // Stir bar & vortex cone animation
        handles.stirBarMesh.rotation.y += (cfg.stirrerRpm / 60) * Math.PI * 2 * dt * 0.35;
        handles.erlenmeyerVortexMesh.visible = cfg.stirrerRpm > 120;
        handles.erlenmeyerVortexMesh.rotation.y -= dt * (cfg.stirrerRpm / 120);
        handles.erlenmeyerVortexMesh.position.y = handles.erlenmeyerMeniscus.position.y - 0.035;

        // Hotplate thermal glow + coil ring
        const heatNorm = Math.max(0, (cfg.temperatureC - 44) / 51);
        handles.hotplateTopMat.emissiveIntensity = heatNorm * 0.72;
        handles.hotplateCoilMat.emissiveIntensity = heatNorm * 1.4;
        handles.hotplateLedMat.color.setHex(cfg.temperatureC > 55 ? 0xf59e0b : 0x10b981);
        handles.hotplateLedMat.emissive.setHex(cfg.temperatureC > 55 ? 0xf59e0b : 0x10b981);

        // Bunsen burner flickering flame & distillate drip
        const flicker = 1 + Math.sin(elapsed * 28) * 0.08 + Math.cos(elapsed * 17) * 0.06;
        handles.bunsenFlameOuter.scale.set(1, flicker, 1);
        handles.bunsenFlameInner.scale.set(1, flicker * 0.96, 1);
        handles.bunsenPointLight.intensity = 0.75 + Math.sin(elapsed * 22) * 0.18;

        const distY = 0.48 - ((elapsed * 0.65) % 1) * 0.34;
        handles.distillateDropMesh.position.y = distY;

        // Burette column & droplet
        const burFrac = Math.max(0.08, 1 - cfg.addedReagentMl / 50);
        handles.buretteLiquid.scale.set(1, burFrac, 1);
        handles.buretteLiquid.position.y = 0.68 + 0.31 * burFrac;
        handles.buretteValveHandle.rotation.z =
          cfg.autoDrip || dropAnimRef.current.active ? Math.PI / 2 : 0;

        if (dropAnimRef.current.active) {
          handles.buretteDropMesh.visible = true;
          dropAnimRef.current.y -= dt * 1.45;
          handles.buretteDropMesh.position.y = dropAnimRef.current.y;
          if (dropAnimRef.current.y <= handles.erlenmeyerMeniscus.position.y + 0.128) {
            dropAnimRef.current.active = false;
            handles.buretteDropMesh.visible = false;
          }
        }

        // Element-drop sample projectile + lively alkali skittering across meniscus
        if (fx.dropping) {
          handles.droppedSampleMesh.visible = true;
          handles.droppedSampleMesh.scale.setScalar(1);
          handles.droppedSampleMat.color.set(fx.sampleHex);
          fx.dropY -= dt * 1.95;
          handles.droppedSampleMesh.position.set(0, fx.dropY, 0);
          handles.droppedSampleMesh.rotation.x += dt * 4.5;
          handles.droppedSampleMesh.rotation.z += dt * 3.2;
          if (fx.dropY <= handles.erlenmeyerMeniscus.position.y - 0.01) {
            fx.dropping = false;
            fx.splashTimer = 0.85;
            if (fx.isAlkaliSkitter) {
              fx.skitterTimer = fx.skitterDuration || 4.8;
            } else {
              handles.droppedSampleMesh.visible = false;
            }
          }
        } else if (fx.isAlkaliSkitter && fx.skitterTimer > 0) {
          fx.skitterTimer = Math.max(0, fx.skitterTimer - dt);
          const life = fx.skitterTimer / Math.max(0.1, fx.skitterDuration);
          const r = 0.052 * (0.45 + 0.55 * Math.abs(Math.sin(elapsed * 4.3)));
          fx.skitterX = Math.cos(elapsed * 6.8) * r;
          fx.skitterZ = Math.sin(elapsed * 5.3) * r;
          handles.droppedSampleMesh.visible = true;
          handles.droppedSampleMat.color.set('#E2E8F0');
          handles.droppedSampleMesh.position.set(
            fx.skitterX,
            handles.erlenmeyerMeniscus.position.y + 0.012 + Math.sin(elapsed * 18) * 0.006,
            fx.skitterZ
          );
          handles.droppedSampleMesh.scale.setScalar(0.35 + life * 0.65);
          handles.droppedSampleMesh.rotation.y += dt * 9.5;
          if (fx.skitterTimer <= 0) {
            fx.isAlkaliSkitter = false;
            handles.droppedSampleMesh.visible = false;
          }
        } else {
          handles.droppedSampleMesh.visible = false;
          fx.skitterX = 0;
          fx.skitterZ = 0;
        }

        // Splash ripple ring
        if (fx.splashTimer > 0 || (fx.isAlkaliSkitter && fx.skitterTimer > 0)) {
          fx.splashTimer = Math.max(0, fx.splashTimer - dt);
          handles.splashRingMesh.visible = true;
          const p =
            fx.splashTimer > 0
              ? 1 - fx.splashTimer / 0.85
              : (elapsed * 1.9) % 1;
          handles.splashRingMesh.position.set(
            fx.skitterX,
            handles.erlenmeyerMeniscus.position.y + 0.008,
            fx.skitterZ
          );
          handles.splashRingMesh.scale.setScalar(0.5 + p * 2.5);
          handles.splashRingMat.opacity = Math.max(0, (1 - p) * 0.85);
        } else {
          handles.splashRingMesh.visible = false;
        }

        // Element flame test emission cone (follows skittering alkali globule!)
        if (fx.flameTimer > 0) {
          fx.flameTimer = Math.max(0, fx.flameTimer - dt);
          handles.reactionFlameGroup.visible = true;
          handles.reactionFlameOuterMat.color.set(fx.flameHex);
          const fScale = 0.9 + Math.sin(elapsed * 24) * 0.14;
          const fade = Math.min(1, fx.flameTimer * 0.7);
          handles.reactionFlameGroup.scale.set(fade * fScale, fade * (fScale + 0.15), fade * fScale);
          handles.reactionFlameOuterMat.opacity = fade * 0.85;
          handles.reactionFlameInnerMat.opacity = fade * 0.9;
          handles.reactionFlameGroup.position.set(
            fx.skitterX,
            handles.erlenmeyerMeniscus.position.y + 0.04,
            fx.skitterZ
          );
        } else {
          handles.reactionFlameGroup.visible = false;
        }

        // Settling crystalline precipitate inside Erlenmeyer
        if (fx.hasPrecipitate) {
          handles.precipitateInstanced.visible = true;
          _targetPrecipColor.set(fx.precipHex);
          handles.precipitateMat.color.copy(_targetPrecipColor);
          const pSeeds = precipSeedsRef.current;
          for (let i = 0; i < pSeeds.length; i++) {
            const ps = pSeeds[i];
            ps.progress = Math.min(1, ps.progress + dt * ps.fallSpeed);
            const y = 0.017 + ps.yOffset + (1 - ps.progress) * 0.14 * liqScaleY;
            _dummyObj.position.set(
              Math.cos(ps.angle) * ps.r,
              y,
              Math.sin(ps.angle) * ps.r
            );
            _dummyObj.rotation.set(elapsed + i, elapsed * 0.5, 0);
            _dummyObj.scale.setScalar(0.85 + (i % 3) * 0.2);
            _dummyObj.updateMatrix();
            handles.precipitateInstanced.setMatrixAt(i, _dummyObj.matrix);
          }
          handles.precipitateInstanced.instanceMatrix.needsUpdate = true;
        } else {
          handles.precipitateInstanced.visible = false;
        }

        // Dynamic flask positions relative to chemGroup (so bubbles & steam follow moved flasks!)
        _vecA.set(0, 0, 0);
        handles.erlenFlaskGroup.localToWorld(_vecA);
        handles.chemGroup.worldToLocal(_vecA);
        _vecB.set(0, 0, 0);
        handles.roundFlaskGroup.localToWorld(_vecB);
        handles.chemGroup.worldToLocal(_vecB);

        // Rising Gas Bubbles (96 instances)
        const bRate = Math.max(
          cfg.chemState.bubbleRate,
          fx.overrideTimer > 0 ? fx.overrideBubbleBoost : 0
        );
        const seeds = bubbleSeedsRef.current;
        const activeBubbles = Math.floor(seeds.length * Math.min(1, 0.15 + bRate * 0.85));
        for (let i = 0; i < seeds.length; i++) {
          if (i >= activeBubbles) {
            _dummyObj.position.set(0, -10, 0);
            _dummyObj.scale.setScalar(0.0001);
          } else {
            const s = seeds[i];
            const cy = (elapsed * s.speed * (0.65 + bRate * 1.1) + s.phase) % 1;
            if (!s.inRoundFlask) {
              const r = s.radius * (1 - cy * 0.35);
              _dummyObj.position.set(
                _vecA.x + Math.cos(s.angle + elapsed * 1.4) * r,
                _vecA.y + 0.022 + cy * (0.145 * liqScaleY),
                _vecA.z + Math.sin(s.angle + elapsed * 1.4) * r
              );
            } else {
              _dummyObj.position.set(
                _vecB.x + Math.cos(s.angle + elapsed * 0.9) * s.radius * 0.72,
                _vecB.y + 0.045 + cy * 0.19,
                _vecB.z + Math.sin(s.angle + elapsed * 0.9) * s.radius * 0.72
              );
            }
            _dummyObj.scale.setScalar(0.6 + cy * 0.8);
          }
          _dummyObj.updateMatrix();
          handles.bubbleInstanced.setMatrixAt(i, _dummyObj.matrix);
        }
        handles.bubbleInstanced.instanceMatrix.needsUpdate = true;

        // Rising Vapor / Steam Plumes (44 instances — both Erlenmeyer & boiling flask!)
        const boilBoost = cfg.temperatureC >= 92 ? 1.15 : cfg.temperatureC >= 70 ? 0.65 : 0;
        const vRate = Math.max(
          cfg.chemState.vaporRate,
          boilBoost,
          fx.overrideTimer > 0 ? fx.overrideVaporBoost : 0
        );
        handles.roundFlaskGroup.getWorldPosition(_vecB);
        const vCount = handles.vaporInstanced.count;
        for (let i = 0; i < vCount; i++) {
          if (vRate <= 0.02) {
            _dummyObj.position.set(0, -10, 0);
            _dummyObj.scale.setScalar(0.0001);
          } else {
            const useRound = cfg.temperatureC >= 74 && i % 3 === 0;
            const p = (elapsed * (useRound ? 0.56 : 0.48) + i / vCount) % 1;
            const sway = Math.sin(elapsed * 2.1 + i) * 0.048 * p;
            const baseV = useRound ? _vecB : _vecA;
            const startY = useRound ? baseV.y + 0.24 : baseV.y + 0.42;
            _dummyObj.position.set(baseV.x + sway, startY + p * (0.48 + vRate * 0.22), baseV.z + Math.cos(i * 1.7) * 0.032 * p);
            _dummyObj.scale.setScalar((0.55 + p * 1.68) * vRate);
          }
          _dummyObj.updateMatrix();
          handles.vaporInstanced.setMatrixAt(i, _dummyObj.matrix);
        }
        handles.vaporInstanced.instanceMatrix.needsUpdate = true;

        // ---- VIRTUAL CHEMICAL EXPLOSION FX (Flash, Fireball, Shockwaves, Sparks, Smoke, Droplets) ----
        const ex = explosionRef.current;
        if (ex.pendingDelay >= 0) {
          ex.pendingDelay -= dt;
          if (ex.pendingDelay <= 0) {
            ex.pendingDelay = -1;
            ex.active = true;
            ex.elapsed = 0;
            ex.duration = 2.65;
            ex.intensity = ex.pendingIntensity;
            ex.colorHex = ex.pendingColorHex;
            ex.dropletHex = ex.pendingDropletHex;
            ex.shakeTimer = 0.62;
            ex.shakeAmp = 0.052 * Math.min(1.65, ex.intensity);
            applyBlastShockwaveRef.current(ex.intensity);
            playProceduralLabTone('explosion', cfg.soundEnabled);
          }
        }
        if (ex.secondPopDelay >= 0) {
          ex.secondPopDelay -= dt;
          if (ex.secondPopDelay <= 0) {
            ex.secondPopDelay = -1;
            ex.active = true;
            ex.elapsed = 0;
            ex.duration = 2.4;
            ex.intensity = Math.max(0.95, ex.pendingIntensity * 0.85);
            ex.shakeTimer = 0.48;
            ex.shakeAmp = 0.044 * Math.min(1.5, ex.intensity);
            applyBlastShockwaveRef.current(ex.intensity * 0.9);
            playProceduralLabTone('explosion', cfg.soundEnabled);
          }
        }

        if (ex.active) {
          ex.elapsed += dt;
          const t = ex.elapsed;
          const life = t / ex.duration;
          const pwr = ex.intensity;

          if (life >= 1) {
            ex.active = false;
            handles.explosionGroup.visible = false;
            handles.explosionLight.intensity = 0;
          } else {
            handles.explosionGroup.visible = true;
            handles.explosionGroup.position.set(
              fx.skitterX,
              handles.erlenmeyerMeniscus.position.y + 0.06,
              fx.skitterZ
            );

            // Core white-hot flash
            const flashAlpha = Math.max(0, 1 - t * 3.4);
            handles.explosionFlashCore.scale.setScalar((0.6 + t * 8.2) * pwr);
            handles.explosionFlashCoreMat.opacity = flashAlpha * 0.96;

            // Expanding additive fireball shell
            const fbAlpha = Math.max(0, 1 - Math.pow(t / 0.85, 1.35));
            handles.explosionFireballMat.color.set(ex.colorHex);
            handles.explosionFireballMat.opacity = fbAlpha * 0.84;
            const fbScale = (0.55 + Math.pow(t, 0.55) * 4.4) * pwr;
            handles.explosionFireballMesh.scale.set(
              fbScale * (1 + Math.sin(t * 28) * 0.08),
              fbScale * (1.12 + Math.cos(t * 24) * 0.08),
              fbScale
            );
            handles.explosionFireballMesh.rotation.y += dt * 3.2;

            // Dual expanding shockwave rings
            const ringA = Math.min(1, t / 0.95);
            handles.explosionShockRingAMat.color.set(ex.colorHex);
            handles.explosionShockRingAMat.opacity = Math.max(0, (1 - ringA) * 0.9);
            handles.explosionShockRingA.scale.setScalar((0.45 + ringA * 6.8) * pwr);

            const ringB = Math.min(1, Math.max(0, (t - 0.04) / 0.85));
            handles.explosionShockRingBMat.opacity = Math.max(0, (1 - ringB) * 0.78);
            handles.explosionShockRingB.scale.setScalar((0.4 + ringB * 5.6) * pwr);

            // Point light flash
            handles.explosionLight.color.set(ex.colorHex);
            handles.explosionLight.intensity = Math.max(0, (1 - t * 1.9) * 7.8 * pwr);

            // 90 ballistic embers/sparks
            handles.explosionSparksMat.color.set(ex.colorHex);
            handles.explosionSparksMat.opacity = Math.max(0, 1 - t / 1.85);
            const sparks = explosionSeedsRef.current.sparks;
            for (let i = 0; i < sparks.length; i++) {
              const s = sparks[i];
              const px = s.vx * t * (0.85 + pwr * 0.35);
              let py = s.vy * t - 1.9 * t * t;
              const pz = s.vz * t * (0.85 + pwr * 0.35);
              if (py < -0.26) {
                py = -0.26 + Math.abs(py + 0.26) * 0.22;
              }
              _dummyObj.position.set(px, py, pz);
              _dummyObj.rotation.set(t * s.rotSpd, t * s.rotSpd * 0.7, i);
              _dummyObj.scale.setScalar(
                Math.max(0.001, s.scale * (1 - t / 2.0) * pwr)
              );
              _dummyObj.updateMatrix();
              handles.explosionSparksInstanced.setMatrixAt(i, _dummyObj.matrix);
            }
            handles.explosionSparksInstanced.instanceMatrix.needsUpdate = true;

            // 36 billowing smoke puffs
            handles.explosionSmokeMat.opacity = Math.max(0, (1 - life) * 0.56);
            const smoke = explosionSeedsRef.current.smoke;
            for (let i = 0; i < smoke.length; i++) {
              const sm = smoke[i];
              const st = Math.max(0, t - sm.delay);
              if (st <= 0) {
                _dummyObj.position.set(0, -10, 0);
                _dummyObj.scale.setScalar(0.0001);
              } else {
                const smLife = Math.min(1, st / ex.duration);
                _dummyObj.position.set(
                  sm.ox + sm.driftX * st * 2.2 * pwr,
                  sm.vy * st * (1.25 + pwr * 0.25),
                  sm.oz + sm.driftZ * st * 2.2 * pwr
                );
                _dummyObj.rotation.set(st * 0.6, st * 0.9, i);
                _dummyObj.scale.setScalar(
                  sm.baseScale * (0.45 + smLife * 2.65) * pwr
                );
              }
              _dummyObj.updateMatrix();
              handles.explosionSmokeInstanced.setMatrixAt(i, _dummyObj.matrix);
            }
            handles.explosionSmokeInstanced.instanceMatrix.needsUpdate = true;

            // 48 reaction-colored liquid splash droplets
            handles.explosionDropletsMat.color.set(ex.dropletHex);
            handles.explosionDropletsMat.opacity = Math.max(0, (1 - t / 1.55) * 0.9);
            const drops = explosionSeedsRef.current.droplets;
            for (let i = 0; i < drops.length; i++) {
              const d = drops[i];
              const px = d.vx * t * pwr;
              const py = d.vy * t * (0.85 + pwr * 0.25) - 2.4 * t * t;
              const pz = d.vz * t * pwr;
              if (py < -0.3) {
                _dummyObj.position.set(0, -10, 0);
                _dummyObj.scale.setScalar(0.0001);
              } else {
                _dummyObj.position.set(px, py, pz);
                _dummyObj.scale.setScalar(d.scale * (1 - t / 1.8));
              }
              _dummyObj.updateMatrix();
              handles.explosionDropletsInstanced.setMatrixAt(i, _dummyObj.matrix);
            }
            handles.explosionDropletsInstanced.instanceMatrix.needsUpdate = true;
          }
        } else {
          handles.explosionGroup.visible = false;
          handles.explosionLight.intensity = 0;
        }

        // ---- BENCH 2D ELASTIC COLLISION, REPULSION & SHOCKWAVE PHYSICS ----
        const physMap = vesselPhysicsRef.current;
        const activeDragId = dragRef.current?.item.id ?? null;
        const movableItems: Array<{ item: LabGrabbableItem; st: VesselPhysicsState; wx: number; wz: number }> = [];
        for (let i = 0; i < handles.grabbables.length; i++) {
          const item = handles.grabbables[i];
          if (!item.root.visible || !item.root.parent) continue;
          let st = physMap.get(item.id);
          if (!st) {
            st = {
              vx: 0, vz: 0, vy: 0, yOff: 0, rotVel: 0,
              tiltX: 0, tiltZ: 0, tiltVelX: 0, tiltVelZ: 0,
              radius: getVesselRadius(item.id),
              mass: getVesselMass(item.id),
              movable: !ANCHORED_RIG_IDS.has(item.id),
            };
            physMap.set(item.id, st);
          }
          if (!st.movable) continue;
          item.root.getWorldPosition(_vecC);
          movableItems.push({ item, st, wx: _vecC.x, wz: _vecC.z });
        }

        // Pairwise repulsion & elastic impulse exchange (flasks push & bounce off each other!)
        for (let i = 0; i < movableItems.length; i++) {
          const a = movableItems[i];
          for (let j = i + 1; j < movableItems.length; j++) {
            const b = movableItems[j];
            // Skip weights sitting cleanly together inside the tray? No, let them repel when pushed!
            const dx = b.wx - a.wx;
            const dz = b.wz - a.wz;
            const minDist = a.st.radius + b.st.radius;
            const distSq = dx * dx + dz * dz;
            if (distSq < minDist * minDist) {
              const dist = Math.sqrt(Math.max(0.0001, distSq));
              const nx = dx / dist;
              const nz = dz / dist;
              const overlap = minDist - dist;
              const aDragged = a.item.id === activeDragId;
              const bDragged = b.item.id === activeDragId;
              const invA = aDragged ? 0 : 1 / a.st.mass;
              const invB = bDragged ? 0 : 1 / b.st.mass;
              const invSum = invA + invB;
              if (invSum <= 0) continue;

              const sepA = overlap * (invA / invSum);
              const sepB = overlap * (invB / invSum);
              a.wx -= nx * sepA;
              a.wz -= nz * sepA;
              b.wx += nx * sepB;
              b.wz += nz * sepB;

              const rvx = (bDragged ? dragMotionRef.current.vx : b.st.vx) - (aDragged ? dragMotionRef.current.vx : a.st.vx);
              const rvz = (bDragged ? dragMotionRef.current.vz : b.st.vz) - (aDragged ? dragMotionRef.current.vz : a.st.vz);
              const relNorm = rvx * nx + rvz * nz;
              if (relNorm < 0) {
                const restitution = 0.52;
                const imp = (-(1 + restitution) * relNorm) / invSum;
                if (!aDragged) {
                  a.st.vx -= nx * imp * invA;
                  a.st.vz -= nz * imp * invA;
                  a.st.tiltVelZ += nx * imp * 1.4;
                  a.st.tiltVelX -= nz * imp * 1.4;
                }
                if (!bDragged) {
                  b.st.vx += nx * imp * invB;
                  b.st.vz += nz * imp * invB;
                  b.st.tiltVelZ -= nx * imp * 1.4;
                  b.st.tiltVelX += nz * imp * 1.4;
                }
                if (cfg.soundEnabled && Math.abs(relNorm) > 0.35 && performance.now() - lastClinkTimeRef.current > 110) {
                  lastClinkTimeRef.current = performance.now();
                  playProceduralLabTone('drop', true);
                }
              }
            }
          }
        }

        // Integrate velocities, bounce off table bounds, settle hops & tilt wobble
        const friction = Math.exp(-3.8 * dt);
        for (let i = 0; i < movableItems.length; i++) {
          const m = movableItems[i];
          const st = m.st;
          if (m.item.id === activeDragId) continue;

          const moving =
            Math.abs(st.vx) > 0.004 ||
            Math.abs(st.vz) > 0.004 ||
            Math.abs(st.vy) > 0.004 ||
            st.yOff > 0.002 ||
            Math.abs(st.tiltX) > 0.002 ||
            Math.abs(st.tiltZ) > 0.002 ||
            Math.abs(st.tiltVelX) > 0.004 ||
            Math.abs(st.tiltVelZ) > 0.004 ||
            Math.abs(st.rotVel) > 0.004;
          if (!moving) continue;

          let nextX = m.wx + st.vx * dt;
          let nextZ = m.wz + st.vz * dt;
          if (nextX < -3.95) { nextX = -3.95; st.vx = Math.abs(st.vx) * 0.55; }
          if (nextX > 3.95) { nextX = 3.95; st.vx = -Math.abs(st.vx) * 0.55; }
          if (nextZ < -1.36) { nextZ = -1.36; st.vz = Math.abs(st.vz) * 0.55; }
          if (nextZ > 1.36) { nextZ = 1.36; st.vz = -Math.abs(st.vz) * 0.55; }

          st.vx *= friction;
          st.vz *= friction;
          st.rotVel *= Math.exp(-4.2 * dt);

          // Vertical hop gravity settling
          if (st.yOff > 0 || st.vy > 0) {
            st.vy -= 11.5 * dt;
            st.yOff += st.vy * dt;
            if (st.yOff <= 0) {
              st.yOff = 0;
              if (st.vy < -0.55) {
                st.vy = -st.vy * 0.36;
              } else {
                st.vy = 0;
              }
            }
          }

          // Upright spring-damped wobble
          st.tiltVelX += (-st.tiltX * 36 - st.tiltVelX * 6.5) * dt;
          st.tiltVelZ += (-st.tiltZ * 36 - st.tiltVelZ * 6.5) * dt;
          st.tiltX = THREE.MathUtils.clamp(st.tiltX + st.tiltVelX * dt, -0.55, 0.55);
          st.tiltZ = THREE.MathUtils.clamp(st.tiltZ + st.tiltVelZ * dt, -0.55, 0.55);

          const baseSurfY = computeSurfaceWorldY(m.item, nextX, nextZ);
          _localHit.set(nextX, baseSurfY + st.yOff, nextZ);
          m.item.root.parent?.worldToLocal(_localHit);
          m.item.root.position.copy(_localHit);
          m.item.root.rotation.y += st.rotVel * dt;
          m.item.root.rotation.x = st.tiltX;
          m.item.root.rotation.z = st.tiltZ;
        }

        // ---- ZONE O: OPTICS PRISM & LASER DISPERSION ----
        handles.prismRotaryGroup.rotation.y = THREE.MathUtils.degToRad(cfg.incidenceDeg - 45);
        const optHex = cfg.dispersionMode === 'white' ? '#FEF08A' : cfg.opticsState.beamHex;
        handles.laserEmitterDotMat.color.set(cfg.laserEnabled ? optHex : '#334155');
        handles.laserIncidentBeam.visible = cfg.laserEnabled;
        handles.laserIncidentMat.color.set(optHex);

        if (!cfg.laserEnabled) {
          handles.laserMonoBeam.visible = false;
          handles.laserMonoSpot.visible = false;
          for (let i = 0; i < handles.dispersionRays.length; i++) {
            handles.dispersionRays[i].beam.visible = false;
            handles.dispersionRays[i].spot.visible = false;
          }
        } else if (cfg.dispersionMode === 'mono') {
          const deflRad = THREE.MathUtils.clamp(
            THREE.MathUtils.degToRad((cfg.opticsState.deviationDeg - 18) * 0.65),
            0.05,
            0.78
          );
          handles.laserMonoBeam.visible = true;
          handles.laserMonoBeam.rotation.y = deflRad;
          handles.laserMonoMat.color.set(cfg.opticsState.beamHex);
          handles.laserMonoSpot.visible = true;
          handles.laserMonoSpotMat.color.set(cfg.opticsState.beamHex);
          handles.laserMonoSpot.position.set(
            Math.sin(deflRad) * 0.56,
            0.24,
            0.05 + Math.cos(deflRad) * 0.56
          );
          for (let i = 0; i < handles.dispersionRays.length; i++) {
            handles.dispersionRays[i].beam.visible = false;
            handles.dispersionRays[i].spot.visible = false;
          }
        } else {
          handles.laserMonoBeam.visible = false;
          handles.laserMonoSpot.visible = false;
          const baseRad = THREE.MathUtils.clamp(
            THREE.MathUtils.degToRad((cfg.opticsState.deviationDeg - 18) * 0.62),
            0.08,
            0.66
          );
          const spreadStep = THREE.MathUtils.clamp(
            cfg.opticsState.dispersionSpreadDeg * 0.012,
            0.018,
            0.058
          );
          for (let i = 0; i < handles.dispersionRays.length; i++) {
            const ray = handles.dispersionRays[i];
            const rayAngle = baseRad + (i - 2.5) * spreadStep;
            ray.beam.visible = true;
            ray.beam.rotation.y = rayAngle;
            ray.spot.visible = true;
            ray.spot.position.set(
              Math.sin(rayAngle) * 0.56,
              0.24 + (i - 2.5) * 0.008,
              0.05 + Math.cos(rayAngle) * 0.56
            );
          }
        }

        // ---- ZONE E: ELECTRICITY CIRCUIT, BULB & ELECTROLYSIS ----
        handles.knifeBladeGroup.rotation.x = THREE.MathUtils.damp(
          handles.knifeBladeGroup.rotation.x,
          cfg.circuitClosed ? 0 : -0.92,
          12,
          dt
        );
        const curNorm = Math.min(1, cfg.electroState.currentA / 3.0);
        const targetNeedleRot = 0.92 - curNorm * 1.84;
        handles.ammeterNeedleGroup.rotation.z = THREE.MathUtils.damp(
          handles.ammeterNeedleGroup.rotation.z,
          targetNeedleRot,
          9,
          dt
        );
        const glow = cfg.electroState.bulbGlowNorm;
        handles.bulbFilamentMat.emissiveIntensity = glow * 3.2;
        handles.bulbFilamentMat.emissive.setHex(glow > 0.45 ? 0xfde047 : 0xf97316);
        handles.bulbPointLight.intensity = glow * 1.45;

        const ebCount = handles.electroBubbleInstanced.count;
        const elecActive = cfg.circuitClosed && cfg.electroState.h2RateMlMin > 0.05;
        const elecSpeed = 0.4 + Math.min(2.2, cfg.electroState.h2RateMlMin * 0.25);
        for (let i = 0; i < ebCount; i++) {
          if (!elecActive) {
            _dummyObj.position.set(0, -10, 0);
            _dummyObj.scale.setScalar(0.0001);
          } else {
            // 2:1 Cathode H2 (left x = -0.068, first 40 bubbles) vs Anode O2 (right x = +0.068, 20 bubbles)
            const isCathode = i < 40;
            const ex = isCathode ? -0.068 : 0.068;
            const p = (elapsed * elecSpeed * (0.8 + (i % 5) * 0.12) + i * 0.17) % 1;
            const jx = Math.sin(elapsed * 5 + i) * 0.011;
            const jz = Math.cos(elapsed * 4 + i) * 0.011;
            _dummyObj.position.set(ex + jx, 0.05 + p * 0.19, jz);
            _dummyObj.scale.setScalar(0.55 + p * 0.6);
          }
          _dummyObj.updateMatrix();
          handles.electroBubbleInstanced.setMatrixAt(i, _dummyObj.matrix);
        }
        handles.electroBubbleInstanced.instanceMatrix.needsUpdate = true;

        // ---- CENTER ZONE: MICROSCOPE TURRET & DIGITAL STOPWATCH ----
        handles.microscopeTurretGroup.rotation.y = THREE.MathUtils.damp(
          handles.microscopeTurretGroup.rotation.y,
          cfg.microscopeObjIdx * ((Math.PI * 2) / 3),
          9,
          dt
        );
        if (cfg.stopwatchRunning) {
          stopwatchSimRef.current.elapsedSec += dt;
        }
        const swTenths = Math.floor(stopwatchSimRef.current.elapsedSec * 10);
        if (
          lastLcdRef.current.swTenths !== swTenths ||
          lastLcdRef.current.swRunning !== cfg.stopwatchRunning
        ) {
          handles.updateStopwatchLcd(stopwatchSimRef.current.elapsedSec, cfg.stopwatchRunning);
          lastLcdRef.current.swTenths = swTenths;
          lastLcdRef.current.swRunning = cfg.stopwatchRunning;
        }

        // Live Canvas LCD updates (only repaint when value actually changes)
        if (
          lastLcdRef.current.tempC !== cfg.temperatureC ||
          lastLcdRef.current.rpm !== cfg.stirrerRpm
        ) {
          handles.updateHotplateLcd(cfg.temperatureC, cfg.stirrerRpm);
          lastLcdRef.current.tempC = cfg.temperatureC;
          lastLcdRef.current.rpm = cfg.stirrerRpm;
        }
        if (
          Math.abs(lastLcdRef.current.ph - cfg.chemState.ph) > 0.02 ||
          lastLcdRef.current.label !== cfg.chemState.colorLabel
        ) {
          handles.updatePhLcd(cfg.chemState.ph, cfg.chemState.colorLabel);
          lastLcdRef.current.ph = cfg.chemState.ph;
          lastLcdRef.current.label = cfg.chemState.colorLabel;
        }
        if (
          lastLcdRef.current.electroV !== cfg.electroState.voltageV ||
          lastLcdRef.current.electroA !== cfg.electroState.currentA ||
          lastLcdRef.current.electroClosed !== cfg.circuitClosed
        ) {
          handles.updateElectroLcd(
            cfg.electroState.voltageV,
            cfg.electroState.currentA,
            cfg.electroState.powerW,
            cfg.circuitClosed
          );
          lastLcdRef.current.electroV = cfg.electroState.voltageV;
          lastLcdRef.current.electroA = cfg.electroState.currentA;
          lastLcdRef.current.electroClosed = cfg.circuitClosed;
        }

        // ---- NEW ANALYTICAL & PHYSICS INSTRUMENTS: CENTRIFUGE, OSCILLOSCOPE, ØRSTED COMPASS, GEIGER ----
        handles.centrifugeRotorGroup.rotation.y += (cfg.centrifugeRpm / 60) * Math.PI * 2 * dt * 0.18;

        lastLcdRef.current.oscAccum += dt;
        if (lastLcdRef.current.oscAccum >= 0.075) {
          lastLcdRef.current.oscAccum = 0;
          handles.updateOscilloscopeLcd(
            cfg.oscFreqHz,
            cfg.circuitClosed ? cfg.electroState.voltageV : 0.4,
            elapsed * 4.6,
            cfg.circuitClosed
          );
        }

        // Ørsted Compass needle deflection proportional to circuit current & inverse wire distance
        handles.compassBodyGroup.getWorldPosition(_vecA);
        handles.circuitWireAnchorGroup.getWorldPosition(_vecB);
        const wireDist = Math.max(0.18, _vecA.distanceTo(_vecB));
        const targetDeflRad = cfg.circuitClosed
          ? Math.atan2(cfg.electroState.currentA * 0.9, wireDist * 0.48)
          : 0;
        handles.compassNeedleGroup.rotation.y = THREE.MathUtils.damp(
          handles.compassNeedleGroup.rotation.y,
          targetDeflRad,
          6.5,
          dt
        );

        // Digital Geiger-Müller counter inverse-square law CPM from 238U Uranium sample world distance
        handles.geigerBodyGroup.getWorldPosition(_vecA);
        handles.uraniumSampleGroup.getWorldPosition(_vecB);
        const radDistSq = Math.max(0.055, _vecA.distanceToSquared(_vecB));
        const cpm = Math.min(2400, Math.round(24 + 260 / radDistSq));
        const doseUSvH = Number((cpm * 0.0052).toFixed(2));
        if (Math.abs(cpm - lastLcdRef.current.geigerCpm) >= 4) {
          handles.updateGeigerLcd(cpm, doseUSvH);
          lastLcdRef.current.geigerCpm = cpm;
        }

        // Subtle animated selection/carry ring halo under active 3D apparatus part
        const focusId = activePartIdsRef.current.carriedId || activePartIdsRef.current.selectedId;
        const focusItem = focusId ? grabbableById.get(focusId) : undefined;
        if (focusItem) {
          focusItem.root.getWorldPosition(_vecA);
          handles.root.worldToLocal(_vecA);
          handles.selectionHaloMesh.visible = true;
          handles.selectionHaloMesh.position.set(_vecA.x, _vecA.y + 0.015, _vecA.z);
          handles.selectionHaloMesh.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.06);
        } else {
          handles.selectionHaloMesh.visible = false;
        }

        // Sync React HUD telemetry smoothly at ~8 Hz
        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.12) {
          hudSyncAccum = 0;
          setLiveDynoForceN(Number(pStep.springForceN.toFixed(2)));
          setLiveExtensionMm(Number((pStep.xMeters * 1000).toFixed(1)));
          setLiveGeigerCpm(cpm);
          setLiveGeigerDose(doseUSvH);
          setLiveCompassDeg(Math.round(THREE.MathUtils.radToDeg(handles.compassNeedleGroup.rotation.y)));
        }
      }

      renderer.render(scene, camera);
      kernel.recordFrame();

      scheduleNextLoopFrame(renderer, isSoftwareGl, tick, (id, isTimeout) => {
        timerId = id;
        isTimeoutTimer = isTimeout;
      });
    };

    tick();

    return () => {
      destroyed = true;
      if (isTimeoutTimer) window.clearTimeout(timerId);
      else cancelAnimationFrame(timerId);
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown, { capture: true });
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (archiInstanceRef.current) {
        archiInstanceRef.current.dispose();
        archiInstanceRef.current = null;
      }
      controls.dispose();
      handles.dispose();
      cleanupEnv();
      renderer.dispose();
    };
  }, []);

  const currentMission = LAB3D_THINKING_MISSIONS[missionIdx];
  const localizedMission = LAB3D_MISSIONS_I18N[currentMission.id]?.[lang];
  const missionTitle = localizedMission?.title || currentMission.title;
  const missionQuestion = localizedMission?.question || currentMission.question;
  const missionPromptHint = localizedMission?.promptHint || currentMission.promptHint;
  const missionDerivation =
    localizedMission?.firstPrinciplesDerivation || currentMission.firstPrinciplesDerivation;
  const localizedNumericLabel =
    localizedMission?.numericLabel || currentMission.numericPrompt?.label || '';
  const localizedNumericUnit =
    localizedMission?.numericUnit || currentMission.numericPrompt?.unit || '';
  const selectedOptIdx = missionSelections[currentMission.id];
  const isChecked = Boolean(missionChecked[currentMission.id]);
  const numericValStr = missionNumericInputs[currentMission.id] || '';

  const handleApplyAndVerifyMission = () => {
    const p = currentMission.applyPreset;
    if (p.massKg !== undefined) setMassKg(p.massKg);
    if (p.stiffness1 !== undefined) setStiffness1(p.stiffness1);
    if (p.stiffness2 !== undefined) setStiffness2(p.stiffness2);
    if (p.couplingMode !== undefined) setCouplingMode(p.couplingMode);
    if (p.gravityPlanet !== undefined) setGravityPlanet(p.gravityPlanet);
    if (p.chemExperiment !== undefined) setChemExperiment(p.chemExperiment);
    if (p.acidType !== undefined) setAcidType(p.acidType);
    if (p.indicator !== undefined) setIndicator(p.indicator);
    if (p.addedReagentMl !== undefined) setAddedReagentMl(p.addedReagentMl);
    if (p.temperatureC !== undefined) setTemperatureC(p.temperatureC);
    if (p.laserEnabled !== undefined) setLaserEnabled(p.laserEnabled);
    if (p.dispersionMode !== undefined) setDispersionMode(p.dispersionMode);
    if (p.glassMaterial !== undefined) setGlassMaterial(p.glassMaterial);
    if (p.wavelengthNm !== undefined) setWavelengthNm(p.wavelengthNm);
    if (p.circuitClosed !== undefined) setCircuitClosed(p.circuitClosed);
    if (p.voltageV !== undefined) setVoltageV(p.voltageV);
    if (p.resistanceOhms !== undefined) setResistanceOhms(p.resistanceOhms);
    handleSelectCameraPreset(p.cameraPreset);
    if (p.cameraPreset === 'physics') handlePluckSpring(0.35);
    else if (p.cameraPreset === 'chemistry') handleManualDrop(0);
    setMissionChecked((prev) => ({ ...prev, [currentMission.id]: true }));
    setBlindMode(false);
    playProceduralLabTone('check', soundEnabled);
    onRecordSelfAttempt?.(
      currentMission.domain === 'physics' ? 'Физика' : 'Химия',
      currentMission.title
    );
  };

  const numericEvaluation = useMemo(() => {
    if (!currentMission.numericPrompt || !numericValStr.trim()) return null;
    const parsed = Number(numericValStr.replace(',', '.'));
    if (!Number.isFinite(parsed)) return null;
    const { expectedValue, tolerance, unit } = currentMission.numericPrompt;
    return {
      parsed,
      expectedValue,
      unit: localizedNumericUnit || unit,
      ok: Math.abs(parsed - expectedValue) <= tolerance,
    };
  }, [currentMission, numericValStr, localizedNumericUnit]);

  // Drag-and-drop element directly into 3D viewport
  const onViewportDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverFlask(true);
  };
  const onViewportDragLeave = () => setIsDragOverFlask(false);
  const onViewportDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverFlask(false);
    const sym = e.dataTransfer.getData('text/plain');
    const el = PERIODIC_ELEMENTS.find((x) => x.symbol === sym);
    if (el) handleDropElementIntoFlask(el);
  };

  const forceUnit = lang === 'en' ? 'N' : 'Н';
  const mmUnit = lang === 'en' ? 'mm' : 'мм';
  const gUnit = lang === 'en' ? 'g' : 'г';
  const kUnit = lang === 'en' ? 'N/m' : 'Н/м';
  const mlUnit = lang === 'en' ? 'mL' : 'мл';
  const ms2Unit = lang === 'en' ? 'm/s²' : 'м/с²';
  const secUnit = lang === 'en' ? 's' : 'с';
  const rpmUnit = lang === 'mn' ? 'эрг/мин' : lang === 'en' ? 'rpm' : 'об/м';
  const amuUnit = lang === 'mn' ? 'а.м.н.' : lang === 'en' ? 'u' : 'а.е.м.';

  const webglError =
    webglErrorKind === 'no_webgl'
      ? tr(
          'WebGL контекст недоступен на текущем устройстве. Используйте 2D-симуляторы ниже.',
          'Одоогийн төхөөрөмж дээр WebGL дэмжигдэхгүй байна. Доорх 2D симуляторуудыг ашиглана уу.',
          'WebGL context is unavailable on this device. Please use the 2D simulators below.'
        )
      : webglErrorKind === 'context_lost'
      ? tr(
          'Контекст 3D WebGL временно приостановлен. Восстанавливаем сцену...',
          '3D WebGL орчин түр зогслоо. Сценийг сэргээж байна...',
          '3D WebGL context was temporarily suspended. Restoring the scene...'
        )
      : null;

  return (
    <section
      id="lab-3d"
      className="py-16 sm:py-20 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0D1016] transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Section Header + Mode Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-[#1D4ED8] dark:text-[#60A5FA]">
              <FlaskConical className="w-3.5 h-3.5" />
              <span>
                {tr(
                  '3D-лаборатория Bilimora · Механика, аналитическая химия и таблица Менделеева',
                  'Bilimora 3D лаборатори · Механик, аналитик хими ба Менделеевийн хүснэгт',
                  'Bilimora 3D Laboratory · Mechanics, Analytical Chemistry & Periodic Table'
                )}
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F4F1EA] text-balance">
              {tr(
                '3D-лаборатория и конструктор экспериментов Архи',
                '3D лаборатори ба Архи туршилтын конструктор',
                '3D Laboratory & Archi Experiment Builder'
              )}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
              {tr(
                'Исследуйте пружины, динамометр, маятник, аналитические весы, горелку Бунзена и перегонку с холодильником Либиха, опускайте элементы прямо из таблицы Менделеева в колбу — или задайте любой научный вопрос Архи для 3D-расчёта.',
                'Пүрш, динамометр, дүүжин, аналитик жин, Бунзений шатаагч ба Либихийн хөргүүртэй нэрэлтийг судалж, Менделеевийн хүснэгтээс элементүүдийг шууд колбонд хийнэ үү — эсвэл Архид шинжлэх ухааны асуулт тавьж 3D тооцоолол аваарай.',
                'Explore springs, dynamometers, pendulums, analytical balances, Bunsen burners, and Liebig distillation, drop periodic table elements right into the flask — or ask Archi any science question for live 3D simulation.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setBlindMode((prev) => !prev)}
              className={`px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                blindMode
                  ? 'bg-[#D97706] border-[#D97706] text-white'
                  : 'bg-white dark:bg-[#121418] border-[#E2E8F0] dark:border-[#262A33] text-[#0F172A] dark:text-[#F4F1EA]'
              }`}
            >
              {blindMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>
                {blindMode
                  ? tr('Слепой расчёт: ВКЛ', 'Сохор тооцоо: АСААЛТТАЙ', 'Blind Mode: ON')
                  : tr('Слепой расчёт', 'Сохор тооцоо', 'Blind Mode')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#1D4ED8]" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>
                {soundEnabled
                  ? tr('Звук вкл.', 'Дуу асаалттай', 'Sound On')
                  : tr('Без звука', 'Дуугүй', 'Muted')}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                onOpenAiTeacher(
                  tr(
                    '[SOCRATIC_LAB_3D] Я сейчас в 3D-лаборатории физики и химии. Задай мне один глубокий наводящий вопрос (без готового ответа) по текущему опыту.',
                    '[SOCRATIC_LAB_3D] Би одоо физик, химийн 3D лабораторид байна. Одоогийн туршилтын талаар бэлэн хариу хэлэлгүй гүнзгий чиглүүлэх нэг асуулт асуугаач.',
                    '[SOCRATIC_LAB_3D] I am currently in the 3D physics & chemistry lab. Ask me one deep guiding Socratic question (without giving the answer) about this experiment.'
                  )
                )
              }
              className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BrainCircuit className="w-3.5 h-3.5" />
              <span>{tr('Спросить Архи (Сократ)', 'Архигаас асуух (Сократ)', 'Ask Archi (Socratic)')}</span>
            </button>
          </div>
        </div>

        {/* Workspace Mode Switcher + Archi 3D / Text-to-Illustration Prompt Bar */}
        <div className="p-3 sm:p-4 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-3">
          <div className="flex flex-col xl:flex-row xl:items-center gap-3">
            <div className="inline-flex flex-wrap rounded-lg bg-[#F1F5F9] dark:bg-[#1A1D23] p-1 border border-[#E2E8F0] dark:border-[#262A33] shrink-0">
              <button
                type="button"
                onClick={() => setStageMode('bench')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  stageMode === 'bench'
                    ? 'bg-[#1D4ED8] text-white'
                    : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>{tr('Лабораторный стол 3D', '3D Лабораторийн ширээ', '3D Lab Bench')}</span>
              </button>
              <button
                type="button"
                onClick={() => setStageMode('archi_3d')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  stageMode === 'archi_3d'
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{tr('Архи · 3D-эксперимент', 'Архи · 3D туршилт', 'Archi · 3D Experiment')}</span>
              </button>
              <button
                type="button"
                onClick={() => setStageMode('illustration')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  stageMode === 'illustration'
                    ? 'bg-[#0D9488] text-white'
                    : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{tr('Иллюстрация по тексту', 'Текстээс зураг', 'Text Illustration')}</span>
              </button>
            </div>

            <form
              className="flex-1 flex flex-col sm:flex-row gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                handleRunArchi3D();
              }}
            >
              <input
                type="text"
                value={archiPrompt}
                onChange={(e) => setArchiPrompt(e.target.value)}
                placeholder={
                  stageMode === 'illustration'
                    ? tr(
                        'Опишите сцену для иллюстрации: например, «Покажи как на Ньютона упало яблоко» или «Вулкан в разрезе»...',
                        'Зурах дүрслэлээ бичнэ үү: жишээ нь «Ньютон дээр алим унаж буйг зур» эсвэл «Галт уулын зүсэлт»...',
                        'Describe any scene to illustrate: e.g., "Apple falling on Newton under a tree" or "Volcano cross-section"...'
                      )
                    : tr(
                        'Запрос в 3D или текст для иллюстрации: «Атом золота Au», «Покажи как на Ньютона упало яблоко»...',
                        '3D туршилт эсвэл зурах текст: «Алтны атом Au», «Ньютон дээр алим унаж буйг харуул»...',
                        'Ask for 3D model or text illustration: "Gold atom Au", "Show apple falling on Newton"...'
                      )
                }
                className="flex-1 px-3.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#2E3440] bg-[#F8FAFC] dark:bg-[#0D1016] text-xs sm:text-sm text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/40"
              />
              <button
                type="submit"
                disabled={archiLoading || illustrationLoading}
                className={`px-4 py-2 rounded-lg disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                  willGenerateIllustration
                    ? 'bg-[#0D9488] hover:bg-[#0F766E]'
                    : 'bg-[#7C3AED] hover:bg-[#6D28D9]'
                }`}
              >
                {archiLoading || illustrationLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : willGenerateIllustration ? (
                  <Wand2 className="w-3.5 h-3.5" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>
                  {willGenerateIllustration
                    ? tr('Создать иллюстрацию', 'Зураг бүтээх', 'Create Illustration')
                    : tr('Рассчитать и в 3D', 'Тооцоод 3D-д харах', 'Calculate in 3D')}
                </span>
              </button>
            </form>
          </div>

          <div className="space-y-1.5">
            {stageMode !== 'illustration' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-mono text-[#64748B] dark:text-[#848077] mr-1">
                  {tr('Примеры 3D:', '3D жишээнүүд:', '3D Examples:')}
                </span>
                {QUICK_ARCHI_3D_PROMPTS_BY_LANG[lang].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleRunArchi3D(q, 'force_3d')}
                    className="px-2.5 py-1 rounded-md text-[11px] bg-[#F1F5F9] dark:bg-[#1A1D23] hover:bg-[#E2E8F0] dark:hover:bg-[#252A34] text-[#334155] dark:text-[#CBD5E1] border border-[#E2E8F0] dark:border-[#262A33] cursor-pointer transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-mono text-[#0D9488] dark:text-[#2DD4BF] mr-1">
                {tr('Иллюстрации по тексту:', 'Текстээс зураг:', 'Text Illustrations:')}
              </span>
              {QUICK_ILLUSTRATION_PROMPTS_BY_LANG[lang].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleGenerateIllustration(q)}
                  className="px-2.5 py-1 rounded-md text-[11px] bg-teal-50 dark:bg-teal-950/35 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800/60 cursor-pointer transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Full-Width 3D / Text-to-Illustration Viewport (supports HTML5 drag-drop of chemical elements!) */}
        <div
          onDragOver={onViewportDragOver}
          onDragLeave={onViewportDragLeave}
          onDrop={onViewportDrop}
          className={`relative rounded-2xl border overflow-hidden shadow-lg bg-[#0B1019] transition-colors ${
            isDragOverFlask
              ? 'border-[#14B8A6] ring-4 ring-[#14B8A6]/35'
              : 'border-[#CBD5E1] dark:border-[#262A33]'
          }`}
        >
          {/* Top Selector Ribbon (3D Bench & Archi 3D modes) */}
          {stageMode !== 'illustration' && (
          <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            {stageMode === 'bench' ? (
              <div className="flex flex-wrap items-center gap-1 bg-[#0F172A]/92 border border-slate-700/80 rounded-lg p-1 pointer-events-auto">
                {(
                  [
                    { id: 'overview', label: tr('Весь стол', 'Бүх ширээ', 'Full Bench') },
                    { id: 'optics', label: tr('Оптика · Призма', 'Оптик · Призм', 'Optics · Prism') },
                    { id: 'physics', label: tr('Физика · Приборы', 'Физик · Багаж', 'Physics · Rigs') },
                    { id: 'chemistry', label: tr('Химия · Колбы', 'Хими · Колбо', 'Chemistry · Flasks') },
                    { id: 'electro', label: tr('Ток · Электролиз', 'Гүйдэл · Электролиз', 'Circuit · Electrolysis') },
                    { id: 'shelf', label: tr('Полка реактивов', 'Урвалжийн тавиур', 'Reagent Shelf') },
                    { id: 'top', label: tr('Сверху', 'Дээрээс', 'Top View') },
                  ] as const
                ).map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => handleSelectCameraPreset(cam.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      cameraPreset === cam.id
                        ? 'bg-[#2563EB] text-white'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0F172A]/92 border border-purple-500/40 text-xs text-purple-200 pointer-events-auto">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span className="font-semibold">
                  {archiSpec?.title || tr('3D-эксперимент Архи', 'Архи 3D туршилт', 'Archi 3D Experiment')}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-200">
                  {archiSpec?.epistemicKind}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
              {stageMode === 'bench' && (
                <div className="inline-flex items-center gap-1 bg-[#0F172A]/95 border border-slate-700/80 rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => setInteractionMode('interact')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                      interactionMode === 'interact'
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    title={tr(
                      'Вращать камеру и нажимать приборы (Shift+ЛКМ — перенести деталь)',
                      'Камер эргүүлж багаж ажиллуулах (Shift+чирэх)',
                      'Orbit camera & click instruments (Shift+drag moves any part)'
                    )}
                  >
                    <Eye className="w-3.5 h-3.5 text-sky-400" />
                    <span className="hidden md:inline">{tr('Камера', 'Камер', 'Orbit')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInteractionMode('grab')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      interactionMode === 'grab'
                        ? 'bg-[#0D9488] text-white'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                    title={tr(
                      'Взять, перенести, повернуть и поставить любую из 47 деталей на столе',
                      'Ширээн дээрх 47 зүйлээс дурын хэсгийг авч зөөх',
                      'Grab, carry, rotate & place any of the 47 lab parts'
                    )}
                  >
                    <Move className="w-3.5 h-3.5" />
                    <span>{tr('Взять всё', 'Бүгдийг барих', 'Grab Parts')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPartCatalogOpen((p) => !p)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                      partCatalogOpen
                        ? 'bg-[#2563EB] text-white'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Package className="w-3.5 h-3.5 text-amber-400" />
                    <span>{labParts.length || 47}</span>
                  </button>
                </div>
              )}

              <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0F172A]/92 border border-slate-700/80 text-[11px] font-mono text-slate-300">
                <Hand className="w-3 h-3 text-amber-400" />
                <span>
                  {weightDropZone === 'hook'
                    ? tr(
                        'Отпустите гирю над динамометром, чтобы подвесить на пружину!',
                        'Туухайг пүршинд зүүхийн тулд динамометр дээр тавина уу!',
                        'Release weight over dynamometer to hang on spring!'
                      )
                    : weightDropZone === 'balance'
                    ? tr(
                        'Отпустите гирю над весами, чтобы поставить на чашу!',
                        'Туухайг тавган дээр тавихын тулд жин дээр суллана уу!',
                        'Release weight over balance to place on pan!'
                      )
                    : reagentDropReady
                    ? tr(
                        `Отпустите ${reagentDropReady} над колбой, чтобы добавить реактив!`,
                        `${reagentDropReady}-ийг колбон дээр тавьж урвал эхлүүл!`,
                        `Release ${reagentDropReady} over flask to react!`
                      )
                    : isDragOverFlask
                    ? tr(
                        'Отпустите элемент, чтобы опустить в колбу!',
                        'Колбонд хийхийн тулд элементийг тавьна уу!',
                        'Release element to drop it into the flask!'
                      )
                    : interactionMode === 'grab' && stageMode === 'bench'
                    ? tr(
                        'Тяните любую деталь · Q/E: ±45° · R: на место',
                        'Дурын хэсгийг чир · Q/E: ±45° · R: буцаах',
                        'Drag any part · Q/E: rotate ±45° · R: reset'
                      )
                    : stageMode === 'bench'
                    ? tr(
                        'ЛКМ: вращать · Взять всё или Shift+ЛКМ: двигать приборы',
                        'Чирэх: эргүүлэх · Shift+чирэх: багаж зөөх',
                        'Drag: orbit · Grab Parts or Shift+Drag: move items'
                      )
                    : tr(
                        'ЛКМ: вращать 3D-модель · Колёсико: масштаб',
                        'Хулганаар: 3D загварыг эргүүлэх · Дугуй: томруулах',
                        'Drag: orbit 3D model · Scroll: zoom'
                      )}
                </span>
              </div>
            </div>
          </div>
          )}

          {/* Selected / Carried Lab Part Floating Inspector Bar */}
          {stageMode === 'bench' && activeBenchPart && (
            <div className="absolute top-16 left-3 z-20 max-w-sm rounded-xl bg-[#0F172A]/95 border border-sky-500/45 p-2.5 text-xs text-slate-100 shadow-xl flex flex-wrap items-center gap-2">
              <div className="min-w-0 pr-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-sky-400">
                  {carriedPartId
                    ? tr('В руках', 'Гарт байна', 'Holding')
                    : LAB3D_PART_CATEGORIES_I18N[activeBenchPart.category][lang]}
                </div>
                <div className="font-semibold text-white truncate max-w-[200px]">
                  {activeBenchPart.names[lang]}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleRotatePart(-Math.PI / 4)}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 font-mono text-[11px] cursor-pointer"
                  title="Q (-45°)"
                >
                  -45°
                </button>
                <button
                  type="button"
                  onClick={() => handleRotatePart(Math.PI / 4)}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 font-mono text-[11px] flex items-center gap-1 cursor-pointer"
                  title="E (+45°)"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>+45°</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleResetPart(activeBenchPart.id)}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] cursor-pointer"
                  title={tr('Вернуть эту деталь (R)', 'Байранд нь тавих (R)', 'Reset part (R)')}
                >
                  {tr('На место', 'Буцаах', 'Home')}
                </button>
                {activeBenchPart.reagentSymbol && (
                  <button
                    type="button"
                    onClick={() => handleQuickMixReaction(activeBenchPart.reagentSymbol!, 'water')}
                    className="px-2 py-1 rounded bg-teal-600 hover:bg-teal-500 text-white font-semibold text-[11px] cursor-pointer"
                  >
                    {tr('В колбу', 'Колбо руу', 'Pour')}
                  </button>
                )}
                {(() => {
                  const selW = parseCalWeightG(activeBenchPart.id);
                  if (selW === null) return null;
                  const onHook = hookWeightsG.includes(selW);
                  const onBal = balanceWeightsG.includes(selW);
                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => handleToggleWeightOnHook(selW)}
                        className={`px-2 py-1 rounded text-white font-semibold text-[11px] cursor-pointer ${
                          onHook ? 'bg-amber-600 hover:bg-amber-500' : 'bg-blue-600 hover:bg-blue-500'
                        }`}
                      >
                        {onHook
                          ? tr('Снять с пружины', 'Пүршнээс авах', 'Unhook')
                          : tr('На пружину', 'Пүршинд зүүх', 'Hang')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleWeightOnBalance(selW)}
                        className={`px-2 py-1 rounded text-white font-semibold text-[11px] cursor-pointer ${
                          onBal ? 'bg-slate-600 hover:bg-slate-500' : 'bg-emerald-600 hover:bg-emerald-500'
                        }`}
                      >
                        {onBal
                          ? tr('С весов', 'Жингээс авах', 'Off scale')
                          : tr('На весы', 'Жинд тавих', 'To scale')}
                      </button>
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          {/* All 47 Lab Parts Inventory Overlay Drawer */}
          {stageMode === 'bench' && partCatalogOpen && (
            <div className="absolute top-16 right-3 z-20 w-72 sm:w-80 rounded-xl bg-[#0F172A]/95 border border-slate-700 shadow-2xl overflow-hidden text-xs text-slate-100">
              <div className="px-3 py-2 border-b border-slate-800 flex items-center justify-between gap-2">
                <span className="font-semibold text-white">
                  {tr(`Все детали стола (${labParts.length})`, `Бүх багаж (${labParts.length})`, `All Bench Parts (${labParts.length})`)}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetAllParts}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-amber-300 cursor-pointer"
                  >
                    {tr('Сброс всех', 'Бүгдийг сэргээх', 'Reset all')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPartCatalogOpen(false)}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/70">
                {labParts.map((item, idx) => {
                  const isSel = selectedPartId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectPartFromCatalog(item.id)}
                      className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSel ? 'bg-sky-600/25 text-white' : 'hover:bg-slate-800/80 text-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-medium truncate">
                          {idx + 1}. {item.names[lang]}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {LAB3D_PART_CATEGORIES_I18N[item.category][lang]}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-sky-400 shrink-0">
                        {tr('Найти →', 'Харах →', 'Focus →')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div
            ref={mountRef}
            className={`w-full h-[460px] sm:h-[580px] ${
              stageMode === 'illustration'
                ? 'hidden'
                : carriedPartId
                ? 'cursor-grabbing'
                : interactionMode === 'grab'
                ? 'cursor-pointer'
                : 'cursor-grab active:cursor-grabbing'
            }`}
          />

          {stageMode !== 'illustration' && (
            <div className="pointer-events-auto absolute bottom-3 right-3 z-20">
              <RenderTelemetryHud />
            </div>
          )}

          {stageMode === 'illustration' && (
            <div className="min-h-[460px] sm:min-h-[580px] flex flex-col justify-between p-4 sm:p-6 bg-gradient-to-b from-[#0E1420] via-[#0B1019] to-[#080C14] text-slate-100">
              {/* Illustration Studio Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'illustration', label: tr('Иллюстрация', 'Зураглал', 'Illustration') },
                      { id: 'realistic', label: tr('Реализм', 'Бодит', 'Realistic') },
                      { id: 'diagram', label: tr('Научная схема', 'Шинжлэх ухааны схем', 'Science Diagram') },
                      { id: 'concept', label: tr('Концепт-арт', 'Концепт-арт', 'Concept Art') },
                      { id: 'sketch', label: tr('Эскиз', 'Татлага зураг', 'Sketch') },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      disabled={illustrationLoading}
                      onClick={() => {
                        setIllustrationStyle(st.id);
                        if (illustrationResult?.prompt || archiPrompt.trim().length >= 2) {
                          handleGenerateIllustration(
                            illustrationResult?.prompt || archiPrompt,
                            st.id,
                            illustrationAspect
                          );
                        }
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                        illustrationStyle === st.id
                          ? 'bg-[#0D9488] text-white'
                          : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex rounded-md bg-slate-900 border border-slate-800 p-0.5">
                    {(['16:9', '4:3', '1:1'] as const).map((ar) => (
                      <button
                        key={ar}
                        type="button"
                        disabled={illustrationLoading}
                        onClick={() => {
                          setIllustrationAspect(ar);
                          if (illustrationResult?.prompt) {
                            handleGenerateIllustration(
                              illustrationResult.prompt,
                              illustrationStyle,
                              ar
                            );
                          }
                        }}
                        className={`px-2 py-1 rounded text-[11px] font-mono cursor-pointer transition-colors ${
                          illustrationAspect === ar
                            ? 'bg-slate-700 text-white font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {ar}
                      </button>
                    ))}
                  </div>

                  {illustrationResult && (
                    <>
                      <button
                        type="button"
                        disabled={illustrationLoading}
                        onClick={() =>
                          handleGenerateIllustration(
                            illustrationResult.prompt,
                            illustrationStyle,
                            illustrationAspect
                          )
                        }
                        className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${illustrationLoading ? 'animate-spin' : ''}`} />
                        <span>{tr('Перерисовать', 'Дахин зурах', 'Regenerate')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadIllustration}
                        className="px-2.5 py-1.5 rounded-md bg-[#0D9488] hover:bg-[#0F766E] text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{tr('Скачать PNG', 'PNG татах', 'Download PNG')}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Center Illustration Viewport */}
              <div className="flex-1 flex items-center justify-center py-4">
                {illustrationLoading ? (
                  <div className="flex flex-col items-center text-center max-w-md space-y-3 p-6 rounded-xl bg-slate-900/70 border border-slate-800">
                    <Loader2 className="w-9 h-9 text-[#2DD4BF] animate-spin" />
                    <div className="text-sm font-semibold text-white">
                      {tr(
                        'Создаём иллюстрацию по вашему тексту…',
                        'Таны текстээр зураг бүтээж байна…',
                        'Generating illustration from your text…'
                      )}
                    </div>
                    <div className="text-xs text-slate-400 line-clamp-2">«{archiPrompt}»</div>
                  </div>
                ) : illustrationError ? (
                  <div className="flex flex-col items-center text-center max-w-md space-y-3 p-6 rounded-xl bg-rose-950/35 border border-rose-500/40">
                    <AlertTriangle className="w-8 h-8 text-rose-400" />
                    <p className="text-xs sm:text-sm text-rose-200">{illustrationError}</p>
                    <button
                      type="button"
                      onClick={() => handleGenerateIllustration()}
                      className="px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{tr('Повторить', 'Дахин оролдох', 'Retry')}</span>
                    </button>
                  </div>
                ) : illustrationResult ? (
                  <div className="w-full flex flex-col items-center gap-3">
                    <img
                      src={illustrationResult.imageDataUrl}
                      alt={illustrationResult.prompt}
                      className="max-h-[400px] sm:max-h-[430px] w-auto max-w-full rounded-xl border border-slate-700/80 shadow-2xl object-contain bg-[#060911]"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-center max-w-lg space-y-4 p-6 rounded-xl bg-slate-900/60 border border-slate-800">
                    <div className="w-12 h-12 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-[#2DD4BF]">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-serif text-lg font-bold text-white">
                        {tr(
                          'Иллюстрации по любому текстовому описанию',
                          'Дурын текст тайлбараар зураг бүтээх',
                          'Generate Illustrations from Any Text'
                        )}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                        {tr(
                          'Опишите сцену, эксперимент или явление сверху — например, «Покажи как на Ньютона упало яблоко» — и получите готовую иллюстрацию.',
                          'Дээр дүрслэл, туршилт эсвэл үзэгдлээ бичээрэй — жишээ нь «Ньютон дээр алим унаж буйг зур» — шууд зураг бүтээнэ.',
                          'Describe any scene, historical experiment, or phenomenon above — e.g. "Apple falling on Newton" — to generate a custom illustration.'
                        )}
                      </p>
                    </div>
                    {archiPrompt.trim().length >= 2 && (
                      <button
                        type="button"
                        onClick={() => handleGenerateIllustration(archiPrompt)}
                        className="px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                        <span>
                          {tr(
                            `Нарисовать: «${archiPrompt.slice(0, 40)}${archiPrompt.length > 40 ? '…' : ''}»`,
                            `Зурах: «${archiPrompt.slice(0, 40)}${archiPrompt.length > 40 ? '…' : ''}»`,
                            `Illustrate: "${archiPrompt.slice(0, 40)}${archiPrompt.length > 40 ? '…' : ''}"`
                          )}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Bottom Caption & Tutor Link */}
              {illustrationResult && !illustrationLoading && (
                <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#2DD4BF] mr-2">
                      {illustrationResult.aspectRatio} · {illustrationResult.style}
                    </span>
                    <span className="text-slate-200">{illustrationResult.prompt}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAiTeacher(
                        tr(
                          `Объясни научную суть сцены с моей иллюстрации: «${illustrationResult.prompt}».`,
                          `Миний зурсан «${illustrationResult.prompt}» дүрслэлийн шинжлэх ухааны утгыг тайлбарлаарай.`,
                          `Explain the science behind my generated illustration: "${illustrationResult.prompt}".`
                        )
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <BrainCircuit className="w-3.5 h-3.5" />
                    <span>{tr('Обсудить с репетитором', 'Багштай хэлэлцэх', 'Discuss with Tutor')}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {stageMode !== 'illustration' && webglError && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#0B1019]/95 p-6 text-center">
              <p className="max-w-md text-sm font-semibold text-slate-200">{webglError}</p>
            </div>
          )}

          {/* Collapsible Bottom Control Dock (Bench Mode Only) */}
          {stageMode === 'bench' && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(940px,95%)] z-10 flex flex-col items-center pointer-events-none">
              <button
                type="button"
                onClick={() => setDockCollapsed((p) => !p)}
                className="pointer-events-auto mb-1.5 px-3 py-1 rounded-t-lg bg-[#0F172A]/95 border border-b-0 border-slate-700 text-[11px] font-medium text-slate-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
              >
                {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span>
                  {dockCollapsed
                    ? tr('Показать пульт (H)', 'Удирдлага нээх (H)', 'Show Controls (H)')
                    : tr('Скрыть пульт (H)', 'Удирдлага нуух (H)', 'Hide Controls (H)')}
                </span>
              </button>

              {!dockCollapsed && (
                <div className="pointer-events-auto w-full rounded-xl bg-[#0F172A]/95 border border-slate-700/90 p-3 sm:p-4 text-slate-100 shadow-2xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                    <div className="flex flex-wrap items-center gap-1 bg-slate-900 p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => {
                          setDockTab('physics');
                          handleSelectCameraPreset('physics');
                        }}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                          dockTab === 'physics' ? 'bg-[#2563EB] text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {tr('Механика', 'Механик', 'Mechanics')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDockTab('chemistry');
                          handleSelectCameraPreset('chemistry');
                        }}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                          dockTab === 'chemistry' ? 'bg-[#0D9488] text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {tr('Химия и колбы', 'Хими ба колбо', 'Chemistry & Flasks')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDockTab('optics_electro');
                          handleSelectCameraPreset('optics');
                        }}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                          dockTab === 'optics_electro' ? 'bg-[#7C3AED] text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {tr('Оптика и Ток', 'Оптик ба Гүйдэл', 'Optics & Circuit')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDockTab('view')}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                          dockTab === 'view' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {tr('Вид и таймер', 'Харагдац ба цаг', 'View & Timer')}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-300">
                      <span>
                        F = <strong className="text-sky-400">{blindMode ? `??.?? ${forceUnit}` : `${liveDynoForceN.toFixed(2)} ${forceUnit}`}</strong>
                      </span>
                      <span>
                        Δx = <strong className="text-emerald-400">{blindMode ? `??.? ${mmUnit}` : `${liveExtensionMm.toFixed(1)} ${mmUnit}`}</strong>
                      </span>
                      <span>
                        pH = <strong className="text-amber-400">{blindMode ? '?.??' : chemState.ph.toFixed(2)}</strong>
                      </span>
                      <span>
                        I = <strong className="text-yellow-300">{blindMode ? '?.?? A' : `${electroState.currentA.toFixed(2)} A`}</strong>
                      </span>
                      <span>
                        n = <strong className="text-purple-300">{blindMode ? '?.???' : opticsState.refractiveIndex.toFixed(3)}</strong>
                      </span>
                    </div>
                  </div>

                  {dockTab === 'physics' && (
                    <div className="space-y-3 text-xs">
                      {/* Interactive Brass Calibration Weights Rack */}
                      <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-mono text-amber-300 mr-1 flex items-center gap-1">
                            <Scale className="w-3.5 h-3.5" />
                            {tr('Набор гирь:', 'Туухайн багц:', 'Weights:')}
                          </span>
                          {CAL_WEIGHTS_G.map((g) => {
                            const onHook = hookWeightsG.includes(g);
                            const onBal = balanceWeightsG.includes(g);
                            return (
                              <div key={g} className="inline-flex items-center rounded border border-slate-700 overflow-hidden bg-slate-800">
                                <button
                                  type="button"
                                  onClick={() => handleToggleWeightOnHook(g)}
                                  className={`px-2 py-1 text-[11px] font-mono font-semibold cursor-pointer transition-colors ${
                                    onHook
                                      ? 'bg-amber-500 text-slate-950'
                                      : 'text-slate-200 hover:bg-slate-700'
                                  }`}
                                  title={tr('Подвесить/снять на пружину', 'Пүршинд зүүх/авах', 'Hang/remove on spring')}
                                >
                                  {g} {gUnit}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleWeightOnBalance(g)}
                                  className={`px-1.5 py-1 text-[10px] border-l border-slate-700 cursor-pointer transition-colors ${
                                    onBal
                                      ? 'bg-emerald-600 text-white font-semibold'
                                      : 'text-slate-400 hover:text-white hover:bg-slate-700'
                                  }`}
                                  title={tr('Поставить/снять с весов', 'Жинд тавих/авах', 'Place/remove on balance')}
                                >
                                  <Scale className="w-3 h-3" />
                                </button>
                              </div>
                            );
                          })}
                          {(hookWeightsG.length > 0 || balanceWeightsG.length > 0) && (
                            <button
                              type="button"
                              onClick={handleClearAllWeights}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] text-slate-300 cursor-pointer"
                            >
                              {tr('На лоток', 'Тавиур руу', 'Return all')}
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
                          <span className="text-slate-300">
                            {tr('На весах:', 'Жинд:', 'Scale:')}{' '}
                            <strong className="text-emerald-400">
                              {balanceWeightsG.reduce((a, b) => a + b, 0)} {gUnit}
                            </strong>
                            {' / '}
                            <span className={
                              balanceWeightsG.reduce((a, b) => a + b, 0) === balanceSampleMassG
                                ? 'text-emerald-400 font-semibold'
                                : 'text-amber-300'
                            }>
                              {blindMode
                                ? `??? ${gUnit}`
                                : balanceWeightsG.reduce((a, b) => a + b, 0) === balanceSampleMassG
                                ? tr('БАЛАНС', 'ТЭНЦСЭН', 'BALANCED')
                                : `${balanceSampleMassG} ${gUnit}`}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={handleNewBalanceSample}
                            className="px-2 py-0.5 rounded bg-emerald-700/70 hover:bg-emerald-600 text-white text-[10px] cursor-pointer"
                          >
                            {tr('Новый образец', 'Шинэ дээж', 'New sample')}
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <div className="flex justify-between mb-1 text-slate-300">
                            <span>{tr('Масса на крюке m', 'Дэгээний масс m', 'Hook Mass m')}</span>
                            <span className="font-mono tabular-nums text-white">{(massKg * 1000).toFixed(0)} {gUnit}</span>
                          </div>
                          <input
                            type="range"
                            min={0.05}
                            max={1.0}
                            step={0.05}
                            value={massKg}
                            onChange={(e) => {
                              setHookWeightsG([]);
                              setMassKg(parseFloat(e.target.value));
                            }}
                            className="w-full accent-blue-500"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between mb-1 text-slate-300">
                            <span>{tr('Жёсткость k₁', 'Хөшүүн k₁', 'Stiffness k₁')}</span>
                            <span className="font-mono tabular-nums text-white">{stiffness1} {kUnit}</span>
                          </div>
                          <input
                            type="range"
                            min={15}
                            max={140}
                            step={5}
                            value={stiffness1}
                            onChange={(e) => setStiffness1(parseInt(e.target.value, 10))}
                            className="w-full accent-blue-500"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between mb-1 text-slate-300">
                            <span>{tr('Соединение пружин', 'Пүршний холболт', 'Spring Coupling')}</span>
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                { id: 'single', label: '1' },
                                { id: 'parallel', label: 'k₁+k₂' },
                                { id: 'series', label: tr('Посл.', 'Цуваа', 'Series') },
                              ] as const
                            ).map((mode) => (
                              <button
                                key={mode.id}
                                type="button"
                                onClick={() => setCouplingMode(mode.id)}
                                className={`py-1 rounded border text-[11px] font-medium cursor-pointer ${
                                  couplingMode === mode.id
                                    ? 'bg-blue-600 border-blue-500 text-white'
                                    : 'bg-slate-800 border-slate-700 text-slate-300'
                                }`}
                              >
                                {mode.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-col justify-between gap-1.5">
                          <div className="grid grid-cols-4 gap-1">
                            {(Object.keys(GRAVITY_PRESETS) as GravityPlanetId[]).map((pid) => (
                              <button
                                key={pid}
                                type="button"
                                onClick={() => setGravityPlanet(pid)}
                                className={`py-1 rounded border text-[10px] font-medium cursor-pointer ${
                                  gravityPlanet === pid
                                    ? 'bg-emerald-600 border-emerald-500 text-white'
                                    : 'bg-slate-800 border-slate-700 text-slate-300'
                                }`}
                              >
                                {GRAVITY_PRESET_I18N[pid][lang].label}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => handlePluckSpring(0.65)}
                            className="w-full py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs cursor-pointer"
                          >
                            {tr('Оттянуть и отпустить груз', 'Туухайг татаж тавих', 'Pull & Release Mass')}
                          </button>
                        </div>
                      </div>

                      {/* Extra Physics Controls Row: damping, k2, vectors toggle, snapshot */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-800 items-center">
                        <div>
                          <div className="flex justify-between mb-1 text-slate-300">
                            <span>{tr('Затухание b', 'Унтаралт b', 'Damping b')}</span>
                            <span className="font-mono tabular-nums text-white">{dampingNs.toFixed(2)} N·s/m</span>
                          </div>
                          <input
                            type="range"
                            min={0.05}
                            max={2.0}
                            step={0.05}
                            value={dampingNs}
                            onChange={(e) => setDampingNs(parseFloat(e.target.value))}
                            className="w-full accent-amber-500"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between mb-1 text-slate-300">
                            <span>{tr('Жёсткость k₂', 'Хөшүүн k₂', 'Stiffness k₂')}</span>
                            <span className="font-mono tabular-nums text-white">{stiffness2} {kUnit}</span>
                          </div>
                          <input
                            type="range"
                            min={15}
                            max={140}
                            step={5}
                            value={stiffness2}
                            onChange={(e) => setStiffness2(parseInt(e.target.value, 10))}
                            className="w-full accent-cyan-500"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => setShowForceVectors((v) => !v)}
                          className={`py-1.5 px-2.5 rounded border text-[11px] font-medium cursor-pointer ${
                            showForceVectors
                              ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                              : 'bg-slate-800 border-slate-700 text-slate-300'
                          }`}
                        >
                          {showForceVectors
                            ? tr('Векторы F: ВКЛ', 'Хүчний вектор: АСААЛТТАЙ', 'Force Vectors: ON')
                            : tr('Векторы F: ВЫКЛ', 'Хүчний вектор: УНТРААЛТТАЙ', 'Force Vectors: OFF')}
                        </button>

                        <button
                          type="button"
                          onClick={handleRecordSnapshot}
                          className="py-1.5 px-2.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <BookmarkPlus className="w-3.5 h-3.5" />
                          <span>{tr('Записать точку (F, Δx)', 'Хэмжилт бичих (F, Δx)', 'Record Point (F, Δx)')}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {dockTab === 'chemistry' && (
                    <div className="space-y-3 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-800">
                        <span className="text-[11px] text-slate-400 mr-1">
                          {tr('Быстрые реакции:', 'Шуурхай урвал:', 'Quick Reactions:')}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuickMixReaction('Na', 'water')}
                          className="px-2.5 py-1.5 rounded-md bg-gradient-to-r from-amber-500 to-pink-600 hover:from-amber-400 hover:to-pink-500 text-white font-semibold text-[11px] cursor-pointer flex items-center gap-1 shadow-sm"
                        >
                          <Flame className="w-3 h-3" />
                          <span>{tr('Смешать Na + H₂O', 'Na + H₂O холих', 'Mix Na + H₂O')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleTriggerEvaporation}
                          className="px-2.5 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-white font-semibold text-[11px] cursor-pointer flex items-center gap-1 shadow-sm"
                        >
                          <Droplets className="w-3 h-3" />
                          <span>{tr('Испарение 100°C', 'Ууршилт 100°C', 'Boil & Steam')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTriggerExplosion(1.55, '#FACC15', '#EC4899', false)}
                          className="px-2.5 py-1.5 rounded-md bg-red-600 hover:bg-red-500 text-white font-semibold text-[11px] cursor-pointer flex items-center gap-1 shadow-sm"
                          title={tr(
                            'Виртуальная 3D-детонация с ударной волной (отталкивает колбы!)',
                            'Долгионтой виртуал 3D дэлбэрэлт (колбонууд түлхэгдэнэ!)',
                            'Virtual 3D shockwave blast (scatters glassware!)'
                          )}
                        >
                          <Zap className="w-3 h-3" />
                          <span>{tr('Взрыв!', 'Дэлбэрэлт!', 'Boom!')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTriggerExplosion(1.72, '#FB923C', '#F43F5E', true)}
                          className="px-2 py-1.5 rounded-md bg-orange-600 hover:bg-orange-500 text-white font-semibold text-[11px] cursor-pointer"
                        >
                          {tr('Цепной взрыв', 'Гинжин дэлбэрэлт', 'Chain Blast')}
                        </button>
                        <button
                          type="button"
                          onClick={handleTriggerFoamFountain}
                          className="px-2 py-1.5 rounded-md bg-pink-600 hover:bg-pink-500 text-white font-medium text-[11px] cursor-pointer"
                        >
                          {tr('Фонтан H₂O₂', 'Хөөсөн оргилуур', 'H₂O₂ Foam')}
                        </button>
                        <button
                          type="button"
                          onClick={handleTriggerThermite}
                          className="px-2 py-1.5 rounded-md bg-amber-600 hover:bg-amber-500 text-white font-medium text-[11px] cursor-pointer"
                        >
                          {tr('Термит', 'Термит', 'Thermite')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickMixReaction('K', 'water')}
                          className="px-2 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-purple-500/40 text-purple-200 font-medium text-[11px] cursor-pointer"
                        >
                          K + H₂O
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickMixReaction('Cs', 'water')}
                          className="px-2 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-indigo-500/40 text-indigo-200 font-medium text-[11px] cursor-pointer"
                        >
                          Cs + H₂O
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickMixReaction('Fe', 'cuso4')}
                          className="px-2 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-cyan-200 font-medium text-[11px] cursor-pointer"
                        >
                          Fe + CuSO₄
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickMixReaction('Mg', 'hcl')}
                          className="px-2 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-emerald-500/40 text-emerald-200 font-medium text-[11px] cursor-pointer"
                        >
                          Mg + HCl
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickMixReaction('I', 'air_flame')}
                          className="px-2 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-fuchsia-500/40 text-fuchsia-200 font-medium text-[11px] cursor-pointer"
                        >
                          I₂ ↑ (O₂)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickMixReaction('Cu', 'air_flame')}
                          className="px-2 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-teal-500/40 text-teal-200 font-medium text-[11px] cursor-pointer"
                        >
                          Cu + O₂
                        </button>
                        {evaporationPct > 0 && (
                          <button
                            type="button"
                            onClick={handleRefillFlask}
                            className="px-2 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-sky-400/50 text-sky-300 font-mono text-[11px] cursor-pointer"
                          >
                            {tr(`Долить H₂O (${Math.round(100 - evaporationPct)}%)`, `Ус нэмэх (${Math.round(100 - evaporationPct)}%)`, `Refill (${Math.round(100 - evaporationPct)}%)`)}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleResetAllParts}
                          className="px-2 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-medium text-[11px] flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{tr('Собрать стол', 'Ширээ цэгцлэх', 'Reset Bench')}</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                        <div className="space-y-1.5">
                          <div className="text-slate-300">{tr('Опыт в колбе', 'Колбо дахь туршилт', 'Flask Experiment')}</div>
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                { id: 'titration', label: tr('Титр.', 'Титр', 'Titrat.') },
                                { id: 'carbonate_gas', label: tr('Газ CO₂↑', 'Хий CO₂↑', 'CO₂↑ Gas') },
                                { id: 'copper_complex', label: tr('Медь [Cu]', 'Зэс [Cu]', 'Cu Complex') },
                              ] as const
                            ).map((ex) => (
                              <button
                                key={ex.id}
                                type="button"
                                onClick={() => setChemExperiment(ex.id)}
                                className={`py-1 px-1 rounded border text-[11px] font-medium cursor-pointer truncate ${
                                  chemExperiment === ex.id
                                    ? 'bg-teal-600 border-teal-500 text-white'
                                    : 'bg-slate-800 border-slate-700 text-slate-300'
                                }`}
                              >
                                {ex.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between mb-1 text-slate-300">
                            <span>{tr('Из бюретки (V)', 'Бюреткээс (V)', 'From Burette (V)')}</span>
                            <span className="font-mono tabular-nums text-white">{addedReagentMl.toFixed(1)} {mlUnit}</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={45}
                            step={0.5}
                            value={addedReagentMl}
                            onChange={(e) => setAddedReagentMl(parseFloat(e.target.value))}
                            className="w-full accent-teal-500"
                          />
                          <div className="flex gap-1 mt-1">
                            <button
                              type="button"
                              onClick={() => handleManualDrop(1)}
                              className="flex-1 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] cursor-pointer"
                            >
                              +1 {mlUnit}
                            </button>
                            <button
                              type="button"
                              onClick={() => setAutoDrip((p) => !p)}
                              className={`flex-1 py-1 rounded text-[11px] font-medium cursor-pointer flex items-center justify-center gap-1 ${
                                autoDrip ? 'bg-amber-600 text-white' : 'bg-teal-600 hover:bg-teal-500 text-white'
                              }`}
                            >
                              <Droplets className="w-3 h-3" />
                              <span>
                                {autoDrip
                                  ? tr('Стоп', 'Зогс', 'Stop')
                                  : tr('Капать', 'Дусаах', 'Drip')}
                              </span>
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between mb-1 text-slate-300">
                            <span>{tr('Нагрев плитки T', 'Хавтангийн халаалт T', 'Hotplate T')}</span>
                            <span className="font-mono tabular-nums text-white">{temperatureC} °C</span>
                          </div>
                          <input
                            type="range"
                            min={20}
                            max={95}
                            step={1}
                            value={temperatureC}
                            onChange={(e) => setTemperatureC(parseInt(e.target.value, 10))}
                            className="w-full accent-amber-500"
                          />
                          <div className="flex justify-between items-center mt-1 text-[11px] text-slate-400">
                            <span>{tr('Центрифуга:', 'Центрифуг:', 'Centrifuge:')}</span>
                            <span className="font-mono text-white">{centrifugeRpm} {rpmUnit}</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={6000}
                            step={200}
                            value={centrifugeRpm}
                            onChange={(e) => setCentrifugeRpm(parseInt(e.target.value, 10))}
                            className="w-full accent-cyan-400"
                          />
                        </div>

                        {chemExperiment === 'titration' ? (
                          <div className="space-y-1.5">
                            <div className="text-slate-300">{tr('Кислота и индикатор', 'Хүчил ба индикатор', 'Acid & Indicator')}</div>
                            <div className="grid grid-cols-2 gap-1">
                              <button
                                type="button"
                                onClick={() => setAcidType('acetic')}
                                className={`py-1 rounded border text-[11px] cursor-pointer ${
                                  acidType === 'acetic' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'
                                }`}
                              >
                                CH₃COOH
                              </button>
                              <button
                                type="button"
                                onClick={() => setAcidType('hcl')}
                                className={`py-1 rounded border text-[11px] cursor-pointer ${
                                  acidType === 'hcl' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'
                                }`}
                              >
                                HCl
                              </button>
                            </div>
                            <div className="grid grid-cols-3 gap-1">
                              {(
                                [
                                  { id: 'phenolphthalein', label: tr('ФФ', 'ФФ', 'PhP') },
                                  { id: 'bromothymol', label: tr('БТС', 'БТС', 'BTB') },
                                  { id: 'methyl_orange', label: tr('МО', 'МО', 'MO') },
                                ] as const
                              ).map((ind) => (
                                <button
                                  key={ind.id}
                                  type="button"
                                  onClick={() => setIndicator(ind.id)}
                                  className={`py-1 rounded border text-[11px] cursor-pointer ${
                                    indicator === ind.id ? 'bg-slate-100 text-slate-900 font-semibold' : 'bg-slate-800 border-slate-700 text-slate-300'
                                  }`}
                                >
                                  {ind.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300 leading-relaxed">
                            <div className="font-mono text-teal-400 mb-0.5">{chemState.reactionEquation}</div>
                            <div>{chemState.colorLabel}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {dockTab === 'optics_electro' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      {/* Optics Column 1: Laser & Dispersion */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-slate-300">
                          <span className="font-semibold text-purple-300">
                            {tr('Лазер и спектр', 'Лазер ба спектр', 'Laser & Spectrum')}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setLaserEnabled((p) => !p);
                              handleSelectCameraPreset('optics');
                            }}
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                              laserEnabled ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {laserEnabled ? 'ON' : 'OFF'}
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setDispersionMode('white');
                              handleSelectCameraPreset('optics');
                            }}
                            className={`py-1 rounded border text-[11px] cursor-pointer ${
                              dispersionMode === 'white'
                                ? 'bg-gradient-to-r from-rose-500 via-emerald-500 to-violet-500 border-white/40 text-white font-semibold'
                                : 'bg-slate-800 border-slate-700 text-slate-300'
                            }`}
                          >
                            {tr('Белый спектр', 'Цагаан спектр', 'White Rainbow')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDispersionMode('mono');
                              handleSelectCameraPreset('optics');
                            }}
                            className={`py-1 rounded border text-[11px] cursor-pointer ${
                              dispersionMode === 'mono'
                                ? 'bg-blue-600 border-blue-500 text-white font-semibold'
                                : 'bg-slate-800 border-slate-700 text-slate-300'
                            }`}
                          >
                            {tr('Моно λ', 'Дан λ', 'Mono λ')}
                          </button>
                        </div>
                        {dispersionMode === 'mono' ? (
                          <div>
                            <div className="flex justify-between text-[11px] text-slate-400">
                              <span>λ</span>
                              <span className="font-mono text-white">{wavelengthNm} nm</span>
                            </div>
                            <input
                              type="range"
                              min={400}
                              max={680}
                              step={10}
                              value={wavelengthNm}
                              onChange={(e) => setWavelengthNm(parseInt(e.target.value, 10))}
                              className="w-full accent-purple-500"
                            />
                          </div>
                        ) : (
                          <div>
                            <div className="flex justify-between text-[11px] text-slate-400">
                              <span>{tr('Угол падения', 'Тусгалын өнцөг', 'Incidence')}</span>
                              <span className="font-mono text-white">{incidenceDeg}°</span>
                            </div>
                            <input
                              type="range"
                              min={28}
                              max={72}
                              step={1}
                              value={incidenceDeg}
                              onChange={(e) => setIncidenceDeg(parseInt(e.target.value, 10))}
                              className="w-full accent-purple-500"
                            />
                          </div>
                        )}
                      </div>

                      {/* Optics Column 2: Prism Material */}
                      <div className="space-y-1.5">
                        <div className="text-slate-300 font-semibold text-purple-300">
                          {tr('Материал призмы', 'Призмийн материал', 'Prism Material')}
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {(Object.keys(OPTICS_GLASS_PRESETS) as OpticsGlassId[]).map((gid) => (
                            <button
                              key={gid}
                              type="button"
                              onClick={() => {
                                setGlassMaterial(gid);
                                handleSelectCameraPreset('optics');
                              }}
                              className={`py-1 px-1.5 rounded border text-[10px] font-medium cursor-pointer truncate ${
                                glassMaterial === gid
                                  ? 'bg-purple-600 border-purple-500 text-white'
                                  : 'bg-slate-800 border-slate-700 text-slate-300'
                              }`}
                            >
                              {OPTICS_GLASS_I18N[gid][lang]}
                            </button>
                          ))}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 flex justify-between">
                          <span>δ = {opticsState.deviationDeg.toFixed(1)}°</span>
                          <span>Δδ = {opticsState.dispersionSpreadDeg.toFixed(1)}°</span>
                        </div>
                      </div>

                      {/* Electro Column 3: Knife Switch & Voltage */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-slate-300">
                          <span className="font-semibold text-amber-300 flex items-center gap-1">
                            <Lightbulb className="w-3.5 h-3.5" />
                            <span>{tr('Источник тока', 'Тогтмол гүйдэл', 'DC Supply')}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setCircuitClosed((p) => !p);
                              handleSelectCameraPreset('electro');
                            }}
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                              circuitClosed ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {circuitClosed
                              ? tr('Ключ ЗАМКНУТ', 'Түлхүүр ХААЛТТАЙ', 'Switch CLOSED')
                              : tr('Ключ РАЗОМКНУТ', 'Түлхүүр НЭЭЛТТЭЙ', 'Switch OPEN')}
                          </button>
                        </div>
                        <div>
                          <div className="flex justify-between text-[11px] text-slate-300">
                            <span>{tr('Напряжение U', 'Хүчдэл U', 'Voltage U')}</span>
                            <span className="font-mono text-white">{voltageV.toFixed(1)} V</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={12}
                            step={0.5}
                            value={voltageV}
                            onChange={(e) => {
                              setVoltageV(parseFloat(e.target.value));
                              handleSelectCameraPreset('electro');
                            }}
                            className="w-full accent-amber-500"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[11px] text-slate-300">
                            <span>{tr('Нагрузка R', 'Эсэргүүцэл R', 'Resistance R')}</span>
                            <span className="font-mono text-white">{resistanceOhms} Ω</span>
                          </div>
                          <input
                            type="range"
                            min={4}
                            max={24}
                            step={1}
                            value={resistanceOhms}
                            onChange={(e) => setResistanceOhms(parseInt(e.target.value, 10))}
                            className="w-full accent-amber-500"
                          />
                        </div>
                      </div>

                      {/* Electro Column 4: Electrolysis, Oscilloscope & Power Readout */}
                      <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-1 text-[11px]">
                        <div className="font-semibold text-amber-300">
                          {tr('Ток · Осциллограф', 'Гүйдэл · Осциллограф', 'Circuit · Oscilloscope')}
                        </div>
                        <div className="font-mono text-slate-200 flex justify-between">
                          <span>I = {electroState.currentA.toFixed(2)} A</span>
                          <span>P = {electroState.powerW.toFixed(1)} W</span>
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-slate-400">
                            <span>{tr('Частота ЭЛТ:', 'Осциллограф:', 'Oscilloscope:')}</span>
                            <span className="font-mono text-emerald-300">{oscFreqHz} Hz</span>
                          </div>
                          <input
                            type="range"
                            min={60}
                            max={900}
                            step={20}
                            value={oscFreqHz}
                            onChange={(e) => setOscFreqHz(parseInt(e.target.value, 10))}
                            className="w-full accent-emerald-400"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {dockTab === 'view' && (
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                      <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                        <input
                          type="checkbox"
                          checked={showForceVectors}
                          onChange={(e) => setShowForceVectors(e.target.checked)}
                          className="rounded"
                        />
                        <span>
                          {tr(
                            '3D-векторы сил',
                            '3D хүчний векторууд',
                            '3D Force Vectors'
                          )}
                        </span>
                      </label>

                      <div className="flex items-center gap-2">
                        <span>{tr('Мешалка:', 'Хутгуур:', 'Stirrer:')}</span>
                        <input
                          type="range"
                          min={0}
                          max={900}
                          step={60}
                          value={stirrerRpm}
                          onChange={(e) => setStirrerRpm(parseInt(e.target.value, 10))}
                          className="w-24"
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Microscope className="w-3.5 h-3.5 text-sky-400" />
                        <button
                          type="button"
                          onClick={() => setMicroscopeObjIdx((p) => ((p + 1) % 3) as 0 | 1 | 2)}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-mono cursor-pointer"
                        >
                          {['4×', '10×', '40×'][microscopeObjIdx]}
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <Timer className="w-3.5 h-3.5 text-emerald-400" />
                        <button
                          type="button"
                          onClick={() => setStopwatchRunning((p) => !p)}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] flex items-center gap-1 cursor-pointer"
                        >
                          {stopwatchRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                          <span>{stopwatchRunning ? tr('Пауза', 'Зогс', 'Pause') : tr('Старт', 'Эхлэх', 'Start')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStopwatchRunning(false);
                            stopwatchSimRef.current.elapsedSec = 0;
                            lastLcdRef.current.swTenths = -1;
                          }}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] cursor-pointer"
                        >
                          00:00
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setMassKg(0.4);
                          setStiffness1(50);
                          setStiffness2(75);
                          setCouplingMode('single');
                          setGravityPlanet('earth');
                          setDampingNs(0.45);
                          setChemExperiment('titration');
                          setAddedReagentMl(12.5);
                          setTemperatureC(25);
                          setCentrifugeRpm(1800);
                          setOscFreqHz(240);
                          setAutoDrip(false);
                          setLaserEnabled(true);
                          setDispersionMode('white');
                          setGlassMaterial('flint');
                          setCircuitClosed(true);
                          setVoltageV(6.0);
                          setResistanceOhms(8);
                          setStopwatchRunning(false);
                          stopwatchSimRef.current.elapsedSec = 0;
                          lastLcdRef.current.swTenths = -1;
                          elementFxRef.current.overrideTimer = 0;
                          elementFxRef.current.hasPrecipitate = false;
                          elementFxRef.current.flameTimer = 0;
                          handleResetAllParts();
                          handleSelectCameraPreset('overview');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{tr('Сбросить', 'Шинэчлэх', 'Reset')}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Archi 3D Scientific Explanation Card (shown when in archi_3d mode) */}
        {stageMode === 'archi_3d' && archiSpec && (
          <div className="p-5 sm:p-6 rounded-2xl border border-purple-500/35 bg-white dark:bg-[#121418] space-y-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#262A33] pb-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-700 dark:text-purple-300 font-semibold">
                    {archiSpec.epistemicKind}
                  </span>
                  <span className="text-[#64748B] dark:text-[#848077]">{archiSpec.domain}</span>
                  <span className="text-[#64748B] dark:text-[#848077]">
                    · {archiSource === 'ai'
                      ? tr('Синтезировано Архи', 'Архи нийлэгжүүлсэн', 'Synthesized by Archi')
                      : tr('Верифицированный расчёт СИ', 'Баталгаажсан СИ тооцоо', 'Verified SI Computation')}
                  </span>
                </div>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {archiSpec.title}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleGenerateIllustration(archiSpec.prompt || archiPrompt)}
                  className="px-3 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{tr('Сделать иллюстрацию', 'Зураг болгох', 'Make Illustration')}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenAiTeacher(
                      tr(
                        `Разбери со мной подробнее мой 3D-эксперимент «${archiSpec.title}» (${archiSpec.summary}). Объясни вывод формулы и задай проверочный вопрос.`,
                        `Миний «${archiSpec.title}» (${archiSpec.summary}) 3D туршилтыг хамт дэлгэрэнгүй задлан тайлбарла. Томьёоны гаргалгааг ойлгуулж шалгах асуулт асуугаарай.`,
                        `Walk me through my 3D experiment "${archiSpec.title}" (${archiSpec.summary}) in detail. Derive the formula and ask a check question.`
                      )
                    )
                  }
                  className="px-3.5 py-2 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <BrainCircuit className="w-3.5 h-3.5" />
                  <span>{tr('Обсудить с Архи', 'Архитай хэлэлцэх', 'Discuss with Archi')}</span>
                </button>
              </div>
            </div>

            {archiSpec.metrics.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {archiSpec.metrics.map((m, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]"
                  >
                    <div className="text-[11px] text-[#64748B] dark:text-[#848077]">{m.label}</div>
                    <div className="text-lg font-mono font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
                      {m.value}{' '}
                      {m.unit && <span className="text-xs font-normal text-[#64748B]">{m.unit}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="text-sm text-[#0F172A] dark:text-[#E2E8F0] leading-relaxed">{archiSpec.summary}</p>

            {archiSpec.formulaLatex && (
              <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0D1016] border border-[#E2E8F0] dark:border-[#262A33] overflow-x-auto">
                <ScientificMarkdown content={`$$${archiSpec.formulaLatex}$$`} />
              </div>
            )}

            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
              {archiSpec.explanation}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] text-[11px] text-[#64748B] dark:text-[#848077]">
              <span>
                <strong className="text-amber-600 dark:text-amber-400">
                  {tr('Ограничения модели:', 'Загварын хязгаарлалт:', 'Model limits:')}
                </strong>{' '}
                {archiSpec.limitsNote}
              </span>
              {archiSpec.sources.length > 0 && (
                <span className="font-mono">
                  {tr('Источники:', 'Эх сурвалж:', 'Sources:')} {archiSpec.sources.join(' · ')}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Interactive Mendeleev Periodic Table & Element Drop Panel */}
        <div className="rounded-2xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#262A33] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Atom className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
              <span className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                {tr(
                  'Таблица Менделеева — опустите элемент в 3D-колбу',
                  'Менделеевийн хүснэгт — элементийг 3D колбо руу хийнэ үү',
                  'Periodic Table — Drop an Element into the 3D Flask'
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleQuickMixReaction('Na', 'water')}
                className="px-3 py-1 rounded-md text-xs font-semibold bg-gradient-to-r from-amber-500 to-pink-600 hover:from-amber-400 hover:to-pink-500 text-white flex items-center gap-1 cursor-pointer shadow-sm"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>{tr('Смешать Na + H₂O', 'Na + H₂O холих', 'Mix Na + H₂O')}</span>
              </button>
              <button
                type="button"
                onClick={() => handleTriggerExplosion(1.55, '#FB923C', '#EC4899')}
                className="px-2.5 py-1 rounded-md text-xs font-semibold bg-red-600 hover:bg-red-500 text-white flex items-center gap-1 cursor-pointer shadow-sm mr-1"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{tr('Взрыв!', 'Дэлбэрэлт!', 'Boom!')}</span>
              </button>

              {(Object.keys(REACTION_MEDIA) as ReactionMediumId[]).map((mid) => {
                const m = REACTION_MEDIA[mid];
                const loc = REACTION_MEDIA_I18N[mid][lang];
                return (
                  <button
                    key={mid}
                    type="button"
                    title={`${loc.label} — ${loc.desc}`}
                    onClick={() => setSelectedMedium(mid)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer transition-colors ${
                      selectedMedium === mid
                        ? 'bg-[#0D9488] border-[#0D9488] text-white'
                        : 'bg-[#F8FAFC] dark:bg-[#1A1D23] border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {m.formula}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowPeriodicTable((v) => !v)}
                className="ml-2 px-2.5 py-1 rounded-md text-xs border border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
              >
                {showPeriodicTable
                  ? tr('Свернуть', 'Хураах', 'Collapse')
                  : tr('Открыть', 'Нээх', 'Expand')}
              </button>
            </div>
          </div>

          {showPeriodicTable && (
            <div className="p-4 space-y-4">
              {/* Compact Scrollable 18-Column Grid */}
              <div className="overflow-x-auto pb-1">
                <div
                  className="grid gap-1 min-w-[820px]"
                  style={{ gridTemplateColumns: 'repeat(18, minmax(40px, 1fr))' }}
                >
                  {PERIODIC_ELEMENTS.map((el) => {
                    const meta = CATEGORY_META[el.category];
                    const locName = getLocalizedElementName(el, lang);
                    const isSelected = selectedElement?.z === el.z;
                    return (
                      <button
                        key={el.z}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', el.symbol);
                          setSelectedElement(el);
                        }}
                        onClick={() => handleDropElementIntoFlask(el)}
                        style={{ gridColumn: el.group, gridRow: el.period }}
                        title={`${el.z} ${locName} (${el.symbol}) — ${CATEGORY_META_I18N[el.category][lang]} · ${tr(
                          'кликните или перетащите в 3D-колбу',
                          'дарна уу эсвэл 3D колбо руу чирнэ үү',
                          'click or drag into the 3D flask'
                        )}`}
                        className={`p-1 rounded border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[44px] bg-[#0F172A] ${
                          meta.borderClass
                        } ${
                          isSelected
                            ? 'ring-2 ring-[#2DD4BF] scale-[1.06] z-10 shadow-md'
                            : 'hover:scale-[1.04]'
                        }`}
                      >
                        <div className="text-[9px] font-mono leading-none text-slate-400">{el.z}</div>
                        <div className={`text-xs font-bold leading-tight ${meta.textClass}`}>
                          {el.symbol}
                        </div>
                        <div className="text-[8px] truncate text-slate-300/90 leading-none">
                          {locName}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reaction Outcome Card */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
                {selectedElement && (
                  <div className="lg:col-span-4 p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33] space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-10 h-10 rounded-lg flex flex-col items-center justify-center font-bold text-slate-900 shadow-inner"
                          style={{ backgroundColor: selectedElement.cpkHex }}
                        >
                          <span className="text-[9px] leading-none">{selectedElement.z}</span>
                          <span className="text-sm leading-none">{selectedElement.symbol}</span>
                        </div>
                        <div>
                          <div className="font-bold text-sm text-[#0F172A] dark:text-[#F4F1EA]">
                            {getLocalizedElementName(selectedElement, lang)}
                          </div>
                          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                            {selectedElement.mass.toFixed(2)} {amuUnit} · e⁻: {selectedElement.shells.join('-')}
                          </div>
                        </div>
                      </div>
                    </div>
                    <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                      {getLocalizedElementNote(selectedElement, lang)}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleDropElementIntoFlask(selectedElement)}
                      className="w-full py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white font-semibold cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      <span>
                        {tr(
                          `Опустить ${selectedElement.symbol} в ${REACTION_MEDIA[selectedMedium].formula}`,
                          `${selectedElement.symbol}-ийг ${REACTION_MEDIA[selectedMedium].formula} рүү хийх`,
                          `Drop ${selectedElement.symbol} into ${REACTION_MEDIA[selectedMedium].formula}`
                        )}
                      </span>
                    </button>
                  </div>
                )}

                <div className="lg:col-span-8 p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33] text-xs space-y-2.5">
                  {lastDropOutcome ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-[#0F172A] dark:text-[#F4F1EA]">
                          {lastDropOutcome.title}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold flex items-center gap-1 ${
                            lastDropOutcome.safetyTag === 'virtual_only'
                              ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                              : lastDropOutcome.safetyTag === 'inert'
                              ? 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                              : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {lastDropOutcome.safetyTag === 'virtual_only' && <AlertTriangle className="w-3 h-3" />}
                          <span>
                            ΔT = {lastDropOutcome.deltaTempC > 0 ? `+${lastDropOutcome.deltaTempC}` : '0'} °C
                          </span>
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white dark:bg-[#0D1016] border border-[#E2E8F0] dark:border-[#262A33] font-mono text-xs text-[#0D9488] dark:text-[#2DD4BF]">
                        {lastDropOutcome.equation}
                      </div>
                      <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                        {lastDropOutcome.explanation}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-[#64748B] dark:text-[#848077]">
                          {lastDropOutcome.mechanism}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenAiTeacher(
                              tr(
                                `Объясни механизм химической реакции «${lastDropOutcome.title}»: ${lastDropOutcome.equation}. Почему выделяется/меняется цвет или газ и какие степени окисления меняются?`,
                                `«${lastDropOutcome.title}» химийн урвалын (${lastDropOutcome.equation}) механизмыг тайлбарла. Яагаад өнгө буюу хий өөрчлөгдөж, ямар исэлдэлтийн зэрэг хувирдаг вэ?`,
                                `Explain the mechanism of the chemical reaction "${lastDropOutcome.title}": ${lastDropOutcome.equation}. Why does the color/gas change and which oxidation states shift?`
                              )
                            )
                          }
                          className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <span>{tr('Разобрать с Архи', 'Архитай хамт судлах', 'Analyze with Archi')}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="h-full flex items-center justify-center text-center py-6 text-[#64748B] dark:text-[#94A3B8]">
                      <span>
                        {tr(
                          'Кликните на любой элемент в таблице Менделеева (например, Na, K, Fe, Cu или Mg) или перетащите его прямо в 3D-колбу!',
                          'Менделеевийн хүснэгтээс дурын элемент дээр дарна уу (жишээ нь Na, K, Fe, Cu эсвэл Mg) эсвэл шууд 3D колбо руу чирнэ үү!',
                          'Click any element in the Periodic Table (such as Na, K, Fe, Cu, or Mg) or drag it straight into the 3D flask!'
                        )}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Scientific Telemetry + POE Active Thinking Split Console */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#262A33] pb-3">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                  <Gauge className="w-4 h-4" />
                  <span>{tr('Телеметрия 3D-приборов', '3D багажийн телеметр', '3D Instrument Telemetry')}</span>
                </div>
                <span className="text-xs font-mono text-[#64748B] dark:text-[#848077]">
                  {GRAVITY_PRESET_I18N[gravityPlanet][lang].label} · g = {gravityG.toFixed(2)} {ms2Unit}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="text-[#64748B] dark:text-[#848077]">{tr('Динамометр F', 'Динамометр F', 'Dynamometer F')}</div>
                  <div className="text-xl font-mono font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums mt-0.5">
                    {blindMode ? '??.??' : springEq.weightForceN.toFixed(2)}{' '}
                    <span className="text-xs font-normal text-[#64748B]">{forceUnit}</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="text-[#64748B] dark:text-[#848077]">{tr('Удлинение Δx', 'Суналт Δx', 'Extension Δx')}</div>
                  <div className="text-xl font-mono font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums mt-0.5">
                    {blindMode ? '??.?' : springEq.extensionMm.toFixed(1)}{' '}
                    <span className="text-xs font-normal text-[#64748B]">{mmUnit}</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="text-[#64748B] dark:text-[#848077]">{tr('Эффективная k_eff', 'Үр ашигт k_eff', 'Effective k_eff')}</div>
                  <div className="text-lg font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums mt-0.5">
                    {blindMode ? '??.?' : springEq.effectiveK.toFixed(1)}{' '}
                    <span className="text-xs font-normal text-[#64748B]">{kUnit}</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="text-[#64748B] dark:text-[#848077]">{tr('Период пружины T', 'Пүршний үе T', 'Spring Period T')}</div>
                  <div className="text-lg font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums mt-0.5">
                    {blindMode ? '?.??' : springEq.periodSeconds.toFixed(2)}{' '}
                    <span className="text-xs font-normal text-[#64748B]">{secUnit}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B] dark:text-[#848077] font-mono">
                    {tr('Уравнение колбы', 'Колбоны тэгшитгэл', 'Flask Equation')}
                  </span>
                  <span className="font-mono font-semibold text-[#0D9488] dark:text-[#48B89A]">
                    pH {blindMode ? '?.??' : chemState.ph.toFixed(2)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] font-mono text-[11px] text-[#0F172A] dark:text-[#F4F1EA]">
                  {chemState.reactionEquation}
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="text-[#7C3AED] dark:text-[#C084FC] font-mono text-[10px] uppercase">
                    {tr('Оптика · Призма', 'Оптик · Призм', 'Optics · Prism')}
                  </div>
                  <div className="font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5 tabular-nums">
                    n = {blindMode ? '?.???' : opticsState.refractiveIndex.toFixed(3)} · δ = {blindMode ? '??.?' : opticsState.deviationDeg.toFixed(1)}°
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="text-[#D97706] dark:text-[#FBBF24] font-mono text-[10px] uppercase">
                    {tr('Ток · Электролиз', 'Гүйдэл · Электролиз', 'Ohm · Electrolysis')}
                  </div>
                  <div className="font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5 tabular-nums">
                    {blindMode ? '?.?? A · ??.? W' : `${electroState.currentA.toFixed(2)} A · ${electroState.powerW.toFixed(1)} W`}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="text-[#65A30D] dark:text-[#A3E635] font-mono text-[10px] uppercase flex items-center gap-1">
                    <Radio className="w-3 h-3" />
                    <span>{tr('Гейгер · ²³⁸U', 'Гейгер · ²³⁸U', 'Geiger · ²³⁸U')}</span>
                  </div>
                  <div className="font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5 tabular-nums">
                    {blindMode ? '??? CPM' : `${liveGeigerCpm} CPM · ${liveGeigerDose.toFixed(2)} μSv/h`}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="text-[#0284C7] dark:text-[#38BDF8] font-mono text-[10px] uppercase flex items-center gap-1">
                    <Compass className="w-3 h-3" />
                    <span>{tr('Компас · ЭЛТ', 'Луужин · Осц.', 'Compass · Scope')}</span>
                  </div>
                  <div className="font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5 tabular-nums">
                    {blindMode ? '??°' : `${liveCompassDeg}° · ${oscFreqHz} Hz`}
                  </div>
                </div>
              </div>

              {/* Hooke's Law Measurement Log & Science Lab (FNV-1a) Sync */}
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono uppercase tracking-wider text-[10px] text-[#475569] dark:text-[#B8B3A8]">
                    {tr(`Журнал замеров (${measurementLog.length})`, `Хэмжилтийн бүртгэл (${measurementLog.length})`, `Measurement Log (${measurementLog.length})`)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleRecordSnapshot}
                      className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1A1D23] hover:bg-[#E2E8F0] dark:hover:bg-[#262A33] text-[#0F172A] dark:text-[#F4F1EA] text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <BookmarkPlus className="w-3 h-3" />
                      <span>{tr('Замер', 'Бичих', 'Log')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveToScienceLab}
                      className="px-2 py-1 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[10px] font-semibold cursor-pointer"
                      title="FNV-1a Science Lab"
                    >
                      {tr('В Science Lab', 'Science Lab руу', 'Save FNV-1a')}
                    </button>
                    {measurementLog.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={handleExportMeasurementsCsv}
                          className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F4F1EA] text-[10px] flex items-center gap-1 cursor-pointer"
                          title="Export CSV"
                        >
                          <Download className="w-3 h-3" />
                          <span>CSV</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMeasurementLog([])}
                          className="p-1 rounded border border-[#CBD5E1] dark:border-[#334155] text-[#64748B] hover:text-red-500 cursor-pointer"
                          title={tr('Очистить', 'Цэвэрлэх', 'Clear')}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {savedReproBadge && (
                  <div className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400">
                    {tr('Сохранено в журнал Science Lab:', 'Science Lab бүртгэлд хадгалагдлаа:', 'Saved to Science Lab:')}{' '}
                    <strong>{savedReproBadge}</strong>
                  </div>
                )}

                {measurementLog.length > 0 && (
                  <div className="max-h-36 overflow-y-auto rounded-lg border border-[#E2E8F0] dark:border-[#262A33]">
                    <table className="w-full text-[11px] font-mono tabular-nums">
                      <thead className="bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#64748B] dark:text-[#848077]">
                        <tr>
                          <th className="py-1 px-2 text-left">m ({gUnit})</th>
                          <th className="py-1 px-2 text-right">F ({forceUnit})</th>
                          <th className="py-1 px-2 text-right">Δx ({mmUnit})</th>
                          <th className="py-1 px-2 text-right">k ({kUnit})</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#262A33] text-[#0F172A] dark:text-[#F4F1EA]">
                        {measurementLog.map((r) => (
                          <tr key={r.id}>
                            <td className="py-1 px-2">{r.massG}</td>
                            <td className="py-1 px-2 text-right">{r.forceN.toFixed(2)}</td>
                            <td className="py-1 px-2 text-right">{r.extensionMm.toFixed(1)}</td>
                            <td className="py-1 px-2 text-right">{r.kExp !== null ? r.kExp.toFixed(1) : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 p-5 sm:p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#262A33] pb-3">
              <div>
                <div className="text-xs font-mono uppercase tracking-wider text-[#D97706] dark:text-[#E5AE63]">
                  {tr(
                    'Протокол мышления · Предскажи → Проверь в 3D → Объясни',
                    'Сэтгэлгээний протокол · Таамагла → 3D дээр шалга → Тайлбарла',
                    'Thinking Protocol · Predict → Test in 3D → Explain'
                  )}
                </div>
                <h3 className="text-lg font-serif font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
                  {missionTitle}
                </h3>
              </div>

              <div className="flex items-center gap-1">
                {LAB3D_THINKING_MISSIONS.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMissionIdx(idx)}
                    className={`w-7 h-7 rounded-md text-xs font-mono font-semibold cursor-pointer transition-colors ${
                      missionIdx === idx
                        ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                        : missionChecked[m.id]
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                        : 'bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#475569] dark:text-[#B8B3A8] border border-[#E2E8F0] dark:border-[#262A33]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-sm text-[#0F172A] dark:text-[#F4F1EA] leading-relaxed font-medium">
              {missionQuestion}
            </p>
            <p className="text-xs text-[#64748B] dark:text-[#848077]">
              {tr('Подсказка:', 'Зөвлөгөө:', 'Hint:')} {missionPromptHint}
            </p>

            <div className="space-y-2">
              {currentMission.options.map((opt, idx) => {
                const chosen = selectedOptIdx === idx;
                const locOptLabel = localizedMission?.options[idx]?.label || opt.label;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isChecked}
                    onClick={() =>
                      setMissionSelections((prev) => ({ ...prev, [currentMission.id]: idx }))
                    }
                    className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition-colors cursor-pointer ${
                      isChecked
                        ? opt.isCorrect
                          ? 'border-emerald-600 bg-emerald-500/10 text-[#0F172A] dark:text-[#F4F1EA]'
                          : chosen
                          ? 'border-red-500 bg-red-500/10 text-[#0F172A] dark:text-[#F4F1EA]'
                          : 'border-[#E2E8F0] dark:border-[#262A33] text-[#64748B]'
                        : chosen
                        ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#0F172A] dark:text-[#F4F1EA]'
                        : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8]/60'
                    }`}
                  >
                    {locOptLabel}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {currentMission.numericPrompt && (
                <div>
                  <label className="block font-medium text-[#475569] dark:text-[#B8B3A8] mb-1">
                    {localizedNumericLabel} ({localizedNumericUnit})
                  </label>
                  <input
                    type="text"
                    disabled={isChecked}
                    value={numericValStr}
                    onChange={(e) =>
                      setMissionNumericInputs((prev) => ({
                        ...prev,
                        [currentMission.id]: e.target.value,
                      }))
                    }
                    placeholder={`${tr('Например:', 'Жишээ нь:', 'Example:')} ${currentMission.numericPrompt.expectedValue}`}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA] font-mono"
                  />
                </div>
              )}

              <div className={currentMission.numericPrompt ? '' : 'sm:col-span-2'}>
                <label className="block font-medium text-[#475569] dark:text-[#B8B3A8] mb-1">
                  {tr(
                    'Кратко запишите почему (своё объяснение)',
                    'Яагаад гэдгийг товч бичнэ үү (өөрийн тайлбар)',
                    'Briefly explain why (your own reasoning)'
                  )}
                </label>
                <input
                  type="text"
                  disabled={isChecked}
                  value={studentReasoningNotes[currentMission.id] || ''}
                  onChange={(e) =>
                    setStudentReasoningNotes((prev) => ({
                      ...prev,
                      [currentMission.id]: e.target.value,
                    }))
                  }
                  placeholder={tr('Потому что...', 'Учир нь...', 'Because...')}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA]"
                />
              </div>
            </div>

            {!isChecked ? (
              <button
                type="button"
                disabled={selectedOptIdx === undefined}
                onClick={handleApplyAndVerifyMission}
                className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] disabled:opacity-40 hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer flex items-center gap-2"
              >
                <span>{tr('Проверить гипотезу на 3D-стенде', 'Таамаглалыг 3D ширээн дээр шалгах', 'Test Hypothesis on 3D Bench')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <div className="space-y-3 pt-1">
                {selectedOptIdx !== undefined && (
                  <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33] text-xs space-y-2">
                    <div className="flex items-start gap-2">
                      {currentMission.options[selectedOptIdx]?.isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                      )}
                      <span className="text-[#0F172A] dark:text-[#F4F1EA] leading-relaxed">
                        {localizedMission?.options[selectedOptIdx]?.diagnosis ||
                          currentMission.options[selectedOptIdx]?.diagnosis}
                      </span>
                    </div>
                    {numericEvaluation && (
                      <div className="font-mono text-[11px] text-[#475569] dark:text-[#B8B3A8] pl-6">
                        {tr('Ваш расчёт:', 'Таны тооцоо:', 'Your answer:')}{' '}
                        <strong>{numericEvaluation.parsed} {numericEvaluation.unit}</strong> ·{' '}
                        {tr('Эталон:', 'Жишиг:', 'Reference:')}{' '}
                        <strong className={numericEvaluation.ok ? 'text-emerald-600' : 'text-amber-600'}>
                          {numericEvaluation.expectedValue} {numericEvaluation.unit}
                        </strong>
                      </div>
                    )}
                    <div className="pl-6 pt-1 text-[#475569] dark:text-[#B8B3A8]">
                      <ScientificMarkdown content={missionDerivation} />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAiTeacher(
                        tr(
                          `Проверь моё рассуждение по задаче "${missionTitle}": моя гипотеза — "${
                            selectedOptIdx !== undefined
                              ? localizedMission?.options[selectedOptIdx]?.label || currentMission.options[selectedOptIdx]?.label
                              : ''
                          }". Моё объяснение: "${studentReasoningNotes[currentMission.id] || 'без записи'}".`,
                          `"${missionTitle}" даалгаврын миний бодлогыг шалгана уу: миний таамаглал — "${
                            selectedOptIdx !== undefined
                              ? localizedMission?.options[selectedOptIdx]?.label || currentMission.options[selectedOptIdx]?.label
                              : ''
                          }". Миний тайлбар: "${studentReasoningNotes[currentMission.id] || 'бичлэггүй'}".`,
                          `Check my reasoning on "${missionTitle}": my hypothesis — "${
                            selectedOptIdx !== undefined
                              ? localizedMission?.options[selectedOptIdx]?.label || currentMission.options[selectedOptIdx]?.label
                              : ''
                          }". My explanation: "${studentReasoningNotes[currentMission.id] || 'not entered'}".`
                        )
                      )
                    }
                    className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>{tr('Разобрать с Архи', 'Архитай хамт судлах', 'Analyze with Archi')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setMissionIdx((prev) => (prev + 1) % LAB3D_THINKING_MISSIONS.length)}
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8] cursor-pointer"
                  >
                    {tr('Следующая миссия →', 'Дараагийн даалгавар →', 'Next Mission →')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
