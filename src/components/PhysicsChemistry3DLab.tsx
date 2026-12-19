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
} from 'lucide-react';
import { createShivaStudioRenderer, scheduleNextLoopFrame } from './shiva/three/shiva3dShared.ts';
import { buildPhysicsChemistryLabScene, type Lab3DHandles } from './shiva/three/lab3dSceneBuilder.ts';
import { buildArchi3DExperimentScene, type Archi3DSceneInstance } from './shiva/three/lab3dArchiScene.ts';
import {
  computeChemFlaskState,
  computeSpringEquilibrium,
  GRAVITY_PRESETS,
  LAB3D_THINKING_MISSIONS,
  stepDampedSpring,
  type ChemLabExperimentId,
  type GravityPlanetId,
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
  QUICK_ARCHI_3D_PROMPTS,
  type Archi3DSimSpec,
} from '../utils/archiLab3dEngine.ts';
import type { AcidType, IndicatorType } from '../utils/scienceLabsMath.ts';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';

interface PhysicsChemistry3DLabProps {
  onOpenAiTeacher: (presetPrompt?: string) => void;
  onRecordSelfAttempt?: (subject: string, topic: string) => void;
}

type StageMode = 'bench' | 'archi_3d';
type CameraPresetId = 'overview' | 'physics' | 'chemistry' | 'shelf' | 'top';
type DockTabId = 'physics' | 'chemistry' | 'view';

// Module-level reusable math helpers (zero GC inside animation loop)
const _dummyObj = new THREE.Object3D();
const _targetLiquidColor = new THREE.Color();
const _targetRoundColor = new THREE.Color();
const _targetPrecipColor = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();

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
  onOpenAiTeacher,
  onRecordSelfAttempt,
}) => {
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
    pos: new THREE.Vector3(0.05, 2.52, 4.78),
    target: new THREE.Vector3(-0.02, 1.46, -0.05),
  });

  // UI & Viewport State
  const [stageMode, setStageMode] = useState<StageMode>('bench');
  const [webglError, setWebglError] = useState<string | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [dockTab, setDockTab] = useState<DockTabId>('physics');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('overview');
  const [showForceVectors, setShowForceVectors] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [blindMode, setBlindMode] = useState(false);
  const [isDragOverFlask, setIsDragOverFlask] = useState(false);

  // Physics Rig Parameters
  const [massKg, setMassKg] = useState(0.4);
  const [stiffness1, setStiffness1] = useState(50);
  const [stiffness2, setStiffness2] = useState(75);
  const [couplingMode, setCouplingMode] = useState<SpringCouplingMode>('single');
  const [gravityPlanet, setGravityPlanet] = useState<GravityPlanetId>('earth');
  const [dampingNs, setDampingNs] = useState(0.45);

  // Chemistry Rig Parameters
  const [chemExperiment, setChemExperiment] = useState<ChemLabExperimentId>('titration');
  const [acidType, setAcidType] = useState<AcidType>('acetic');
  const [indicator, setIndicator] = useState<IndicatorType>('phenolphthalein');
  const [addedReagentMl, setAddedReagentMl] = useState(12.5);
  const [temperatureC, setTemperatureC] = useState(25);
  const [autoDrip, setAutoDrip] = useState(false);
  const [stirrerRpm, setStirrerRpm] = useState(420);

  // Periodic Table Element Drop State
  const [selectedMedium, setSelectedMedium] = useState<ReactionMediumId>('water');
  const [selectedElement, setSelectedElement] = useState<PeriodicElement | null>(
    PERIODIC_ELEMENTS.find((e) => e.symbol === 'Na') || null
  );
  const [lastDropOutcome, setLastDropOutcome] = useState<ElementDropOutcome | null>(null);
  const [showPeriodicTable, setShowPeriodicTable] = useState(true);

  // Archi 3D Experiment Generator State
  const [archiPrompt, setArchiPrompt] = useState('Насколько далеко Солнце от Земли?');
  const [archiLoading, setArchiLoading] = useState(false);
  const [archiSpec, setArchiSpec] = useState<Archi3DSimSpec | null>(() =>
    buildDeterministicArchi3DExperiment('Насколько далеко Солнце от Земли?')
  );
  const [archiSource, setArchiSource] = useState<'deterministic' | 'ai' | 'fallback'>('deterministic');

  // POE Thinking Mission State
  const [missionIdx, setMissionIdx] = useState(0);
  const [missionSelections, setMissionSelections] = useState<Record<string, number>>({});
  const [missionNumericInputs, setMissionNumericInputs] = useState<Record<string, string>>({});
  const [missionChecked, setMissionChecked] = useState<Record<string, boolean>>({});
  const [studentReasoningNotes, setStudentReasoningNotes] = useState<Record<string, string>>({});

  // Live telemetry readout state
  const [liveDynoForceN, setLiveDynoForceN] = useState(3.92);
  const [liveExtensionMm, setLiveExtensionMm] = useState(78.5);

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
    dropY: 0.92,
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
    skitterZ: -0.02,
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
  const lastLcdRef = useRef({ tempC: -1, rpm: -1, ph: -99, label: '' });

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
      computeChemFlaskState({
        experimentId: chemExperiment,
        acidType,
        indicator,
        acidVolMl: 25,
        acidConcM: 0.1,
        baseConcM: 0.1,
        addedReagentMl,
        temperatureC,
      }),
    [chemExperiment, acidType, indicator, addedReagentMl, temperatureC]
  );

  const simConfigRef = useRef({
    stageMode,
    springEq,
    massKg,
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
    soundEnabled,
  });

  useEffect(() => {
    simConfigRef.current = {
      stageMode,
      springEq,
      massKg,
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
      soundEnabled,
    };
  }, [
    stageMode,
    springEq,
    massKg,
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
    soundEnabled,
  ]);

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
      const inst = buildArchi3DExperimentScene(archiSpec, renderer);
      scene.add(inst.group);
      archiInstanceRef.current = inst;
      cameraTransitionRef.current = {
        active: true,
        pos: inst.cameraPos.clone(),
        target: inst.cameraTarget.clone(),
      };
    }
  }, [stageMode, archiSpec, cameraPreset]);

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
      const outcome = simulateElementDrop(el, med);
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
      fx.dropY = 0.88;
      fx.sampleHex = el.cpkHex;
      fx.splashTimer = isAlkaliWater ? 1.05 : 0.85;
      fx.isAlkaliSkitter = isAlkaliWater;
      fx.skitterDuration = isAlkaliWater ? 4.8 : 0;
      fx.skitterTimer = 0;
      fx.skitterX = 0;
      fx.skitterZ = -0.02;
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

      onRecordSelfAttempt?.('Химия', `Опыт: ${el.symbol} + ${REACTION_MEDIA[med].formula}`);
    },
    [selectedMedium, soundEnabled, onRecordSelfAttempt]
  );

  const handleQuickMixReaction = useCallback(
    (symbol: string, medium: ReactionMediumId) => {
      const el = PERIODIC_ELEMENTS.find((e) => e.symbol === symbol);
      if (!el) return;
      handleDropElementIntoFlask(el, medium);
    },
    [handleDropElementIntoFlask]
  );

  const handleTriggerExplosion = useCallback(
    (intensity: number = 1.35, colorHex: string = '#FACC15', dropletHex: string = '#EC4899') => {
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
      ex.secondPopDelay = -1;
      ex.shakeTimer = 0.62;
      ex.shakeAmp = 0.055 * Math.min(1.6, intensity);
      const fx = elementFxRef.current;
      fx.overrideLiquidHex = dropletHex;
      fx.overrideBubbleBoost = 1.0;
      fx.overrideVaporBoost = 1.0;
      fx.overrideTimer = 9.0;
      fx.flameTimer = Math.max(fx.flameTimer, 2.8);
      fx.flameHex = colorHex;
      setTemperatureC((prev) => Math.min(95, Math.max(prev, 68)));
      playProceduralLabTone('explosion', soundEnabled);
    },
    [soundEnabled]
  );

  const handleRunArchi3D = useCallback(
    async (overridePrompt?: string) => {
      const q = (overridePrompt ?? archiPrompt).trim();
      if (q.length < 2) return;
      setArchiPrompt(q);

      // Direct chemistry mixing triggers route straight into the interactive 3D flask
      const ql = q.toLowerCase();
      if (/(натрий|\bna\b).*(вод|h2o|h₂o)|(смешай|брось|опусти).*(натрий|\bna\b)/i.test(ql)) {
        handleQuickMixReaction('Na', 'water');
        return;
      }
      if (/(калий|\bk\b).*(вод|h2o|h₂o)/i.test(ql)) {
        handleQuickMixReaction('K', 'water');
        return;
      }
      if (/(цезий|\bcs\b).*(вод|h2o|h₂o)/i.test(ql)) {
        handleQuickMixReaction('Cs', 'water');
        return;
      }
      if (/(взрыв|взорв|бабах|детонац|boom|explode)/i.test(ql)) {
        handleQuickMixReaction('Na', 'water');
        return;
      }
      if (/(желез|\bfe\b).*(купорос|cuso4|медь)/i.test(ql)) {
        handleQuickMixReaction('Fe', 'cuso4');
        return;
      }
      if (/(магний|\bmg\b).*(кислот|hcl)/i.test(ql)) {
        handleQuickMixReaction('Mg', 'hcl');
        return;
      }

      setArchiLoading(true);
      setStageMode('archi_3d');

      // Show instant deterministic preview while contacting API
      const localSpec = buildDeterministicArchi3DExperiment(q);
      if (localSpec) {
        setArchiSpec(localSpec);
        setArchiSource('deterministic');
        setArchiLoading(false);
        onRecordSelfAttempt?.('3D-эксперимент Архи', localSpec.title);
        return;
      }

      try {
        const res = await fetch('/api/lab3d/experiment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: q }),
        });
        if (!res.ok) throw new Error('API_ERROR');
        const data = await res.json();
        if (data?.spec) {
          setArchiSpec(data.spec);
          setArchiSource(data.source || 'ai');
          onRecordSelfAttempt?.('3D-эксперимент Архи', data.spec.title);
        }
      } catch {
        const fallback = buildDeterministicArchi3DExperiment('Насколько далеко Солнце от Земли?');
        if (fallback) {
          setArchiSpec({ ...fallback, prompt: q });
          setArchiSource('fallback');
        }
      } finally {
        setArchiLoading(false);
      }
    },
    [archiPrompt, handleQuickMixReaction, onRecordSelfAttempt]
  );

  // Keyboard shortcut 'H' to toggle HUD dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName || '')
      ) {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Initialize Three.js Studio Scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createShivaStudioRenderer(container);
    if (!studio) {
      setWebglError('WebGL контекст недоступен на текущем устройстве. Используйте 2D-симуляторы ниже.');
      return;
    }

    const { renderer, isSoftwareGl, envMap, cleanupEnv } = studio;
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1019);
    scene.fog = new THREE.FogExp2(0x0b1019, 0.042);
    if (envMap) scene.environment = envMap;
    sceneRef.current = scene;

    const width = Math.max(container.clientWidth || 720, 320);
    const height = Math.max(container.clientHeight || 540, 320);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0.05, 2.52, 4.78);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(-0.02, 1.46, -0.05);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.25;
    controls.maxDistance = 8.8;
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

    const handles = buildPhysicsChemistryLabScene(scene, renderer, isSoftwareGl);
    handlesRef.current = handles;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycast click on 3D hanging weight to pluck the spring directly
    const onPointerDown = (ev: PointerEvent) => {
      if (simConfigRef.current.stageMode !== 'bench') return;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObject(handles.clickableWeightMesh, false);
      if (hits.length > 0) {
        springSimRef.current.vMs += 0.62;
        springSimRef.current.secondaryVMs += 0.48;
        playProceduralLabTone('pluck', simConfigRef.current.soundEnabled);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Контекст 3D WebGL временно приостановлен. Восстанавливаем сцену...');
    };
    const onContextRestored = () => setWebglError(null);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cw = Math.max(entry.contentRect.width, 320);
        const ch = Math.max(entry.contentRect.height, 320);
        camera.aspect = cw / ch;
        camera.updateProjectionMatrix();
        renderer.setSize(cw, ch);
      }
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

        const wScale = 0.68 + Math.min(1, cfg.massKg) * 0.58;
        handles.primaryWeightGroup.scale.setScalar(wScale);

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

        // Gentle Analytical Balance beam oscillation
        handles.balanceBeamGroup.rotation.z = Math.sin(elapsed * 1.45) * 0.032;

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

        const liqScaleY = 0.65 + cfg.chemState.fillFraction * 0.62;
        handles.erlenmeyerLiquid.scale.set(
          1 - cfg.chemState.fillFraction * 0.14,
          liqScaleY,
          1 - cfg.chemState.fillFraction * 0.14
        );
        handles.erlenmeyerLiquid.position.y = 0.128 + 0.092 * liqScaleY;
        handles.erlenmeyerMeniscus.position.y = 0.128 + 0.184 * liqScaleY;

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
          if (dropAnimRef.current.y <= handles.erlenmeyerMeniscus.position.y) {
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
          handles.droppedSampleMesh.position.set(0, fx.dropY, -0.02);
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
          fx.skitterZ = -0.02 + Math.sin(elapsed * 5.3) * r;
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
          fx.skitterZ = -0.02;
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
            const y = 0.145 + ps.yOffset + (1 - ps.progress) * 0.14 * liqScaleY;
            _dummyObj.position.set(
              Math.cos(ps.angle) * ps.r,
              y,
              -0.02 + Math.sin(ps.angle) * ps.r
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
                -0.34 + Math.cos(s.angle + elapsed * 1.4) * r,
                0.15 + cy * (0.145 * liqScaleY),
                0.02 + Math.sin(s.angle + elapsed * 1.4) * r
              );
            } else {
              _dummyObj.position.set(
                0.46 + Math.cos(s.angle + elapsed * 0.9) * s.radius * 0.72,
                0.31 + cy * 0.19,
                -0.26 + Math.sin(s.angle + elapsed * 0.9) * s.radius * 0.72
              );
            }
            _dummyObj.scale.setScalar(0.6 + cy * 0.8);
          }
          _dummyObj.updateMatrix();
          handles.bubbleInstanced.setMatrixAt(i, _dummyObj.matrix);
        }
        handles.bubbleInstanced.instanceMatrix.needsUpdate = true;

        // Rising Vapor / Steam Plumes (44 instances)
        const vRate = Math.max(
          cfg.chemState.vaporRate,
          fx.overrideTimer > 0 ? fx.overrideVaporBoost : 0
        );
        const vCount = handles.vaporInstanced.count;
        for (let i = 0; i < vCount; i++) {
          if (vRate <= 0.02) {
            _dummyObj.position.set(0, -10, 0);
            _dummyObj.scale.setScalar(0.0001);
          } else {
            const p = (elapsed * 0.44 + i / vCount) % 1;
            const sway = Math.sin(elapsed * 1.8 + i) * 0.032 * p;
            _dummyObj.position.set(-0.34 + sway, 0.56 + p * 0.42, 0.02 + Math.cos(i) * 0.02);
            _dummyObj.scale.setScalar((0.5 + p * 1.45) * vRate);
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
            ex.shakeTimer = 0.45;
            ex.shakeAmp = 0.038 * Math.min(1.4, ex.intensity);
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

        // Live Canvas LCD updates (only repaint when value actually changes)
        if (
          lastLcdRef.current.tempC !== cfg.temperatureC ||
          lastLcdRef.current.rpm !== cfg.stirrerRpm
        ) {
          handles.updateHotplateLcd(cfg.temperatureC, cfg.stirrerRpm);
          lastLcdRef.current.tempC = cfg.temperatureC;
          lastLcdRef.current.rpm = cfg.stirrerRpm;
        }
        if (Math.abs(lastLcdRef.current.ph - cfg.chemState.ph) > 0.02) {
          handles.updatePhLcd(cfg.chemState.ph, cfg.chemState.colorLabel);
          lastLcdRef.current.ph = cfg.chemState.ph;
        }

        // Sync React HUD telemetry smoothly at ~8 Hz
        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.12) {
          hudSyncAccum = 0;
          setLiveDynoForceN(Number(pStep.springForceN.toFixed(2)));
          setLiveExtensionMm(Number((pStep.xMeters * 1000).toFixed(1)));
        }
      }

      renderer.render(scene, camera);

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
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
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
    handleSelectCameraPreset(p.cameraPreset);
    if (p.cameraPreset === 'physics') handlePluckSpring(0.35);
    else handleManualDrop(0);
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
      unit,
      ok: Math.abs(parsed - expectedValue) <= tolerance,
    };
  }, [currentMission, numericValStr]);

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
              <span>3D-лаборатория Bilimora · Механика, аналитическая химия и таблица Менделеева</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F4F1EA] text-balance">
              3D-лаборатория и конструктор экспериментов Архи
            </h2>
            <p className="text-sm sm:text-base text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
              Исследуйте пружины, динамометр, маятник, аналитические весы, горелку Бунзена и перегонку с холодильником Либиха, опускайте элементы прямо из таблицы Менделеева в колбу — или задайте любой научный вопрос Архи для 3D-расчёта.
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
              <span>{blindMode ? 'Слепой расчёт: ВКЛ' : 'Слепой расчёт'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#1D4ED8]" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{soundEnabled ? 'Звук вкл.' : 'Без звука'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onOpenAiTeacher(
                  `[SOCRATIC_LAB_3D] Я сейчас в 3D-лаборатории физики и химии. Задай мне один глубокий наводящий вопрос (без готового ответа) по текущему опыту.`
                )
              }
              className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BrainCircuit className="w-3.5 h-3.5" />
              <span>Спросить Архи (Сократ)</span>
            </button>
          </div>
        </div>

        {/* Workspace Mode Switcher + Archi 3D Experiment Prompt Bar */}
        <div className="p-3 sm:p-4 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="inline-flex rounded-lg bg-[#F1F5F9] dark:bg-[#1A1D23] p-1 border border-[#E2E8F0] dark:border-[#262A33] shrink-0">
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
                <span>Лабораторный стол 3D</span>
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
                <span>Архи · 3D-эксперимент</span>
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
                placeholder="Спросите Архи: например, «Насколько далеко Солнце от Земли?» или «Атом золота Au»..."
                className="flex-1 px-3.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#2E3440] bg-[#F8FAFC] dark:bg-[#0D1016] text-xs sm:text-sm text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/40"
              />
              <button
                type="submit"
                disabled={archiLoading}
                className="px-4 py-2 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {archiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>Рассчитать и в 3D</span>
              </button>
            </form>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-mono text-[#64748B] dark:text-[#848077] mr-1">Примеры 3D:</span>
            {QUICK_ARCHI_3D_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleRunArchi3D(q)}
                className="px-2.5 py-1 rounded-md text-[11px] bg-[#F1F5F9] dark:bg-[#1A1D23] hover:bg-[#E2E8F0] dark:hover:bg-[#252A34] text-[#334155] dark:text-[#CBD5E1] border border-[#E2E8F0] dark:border-[#262A33] cursor-pointer transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Full-Width 3D Viewport (supports HTML5 drag-drop of chemical elements!) */}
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
          {/* Top Selector Ribbon */}
          <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            {stageMode === 'bench' ? (
              <div className="flex flex-wrap items-center gap-1 bg-[#0F172A]/92 border border-slate-700/80 rounded-lg p-1 pointer-events-auto">
                {(
                  [
                    { id: 'overview', label: 'Весь стол' },
                    { id: 'physics', label: 'Физика · Приборы' },
                    { id: 'chemistry', label: 'Химия · Колбы' },
                    { id: 'shelf', label: 'Полка реактивов' },
                    { id: 'top', label: 'Сверху' },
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
                <span className="font-semibold">{archiSpec?.title || '3D-эксперимент Архи'}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-200">
                  {archiSpec?.epistemicKind}
                </span>
              </div>
            )}

            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0F172A]/92 border border-slate-700/80 text-[11px] font-mono text-slate-300 pointer-events-auto">
              <Hand className="w-3 h-3 text-amber-400" />
              <span>
                {isDragOverFlask
                  ? 'Отпустите элемент, чтобы опустить в колбу!'
                  : stageMode === 'bench'
                  ? 'ЛКМ: вращать · Перетащите элемент в колбу · Клик по гире: пружина'
                  : 'ЛКМ: вращать 3D-модель · Колёсико: масштаб'}
              </span>
            </div>
          </div>

          <div
            ref={mountRef}
            className="w-full h-[460px] sm:h-[580px] cursor-grab active:cursor-grabbing"
          />

          {webglError && (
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
                <span>{dockCollapsed ? 'Показать пульт (H)' : 'Скрыть пульт (H)'}</span>
              </button>

              {!dockCollapsed && (
                <div className="pointer-events-auto w-full rounded-xl bg-[#0F172A]/95 border border-slate-700/90 p-3 sm:p-4 text-slate-100 shadow-2xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => {
                          setDockTab('physics');
                          handleSelectCameraPreset('physics');
                        }}
                        className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                          dockTab === 'physics' ? 'bg-[#2563EB] text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Пружины, маятник и весы
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDockTab('chemistry');
                          handleSelectCameraPreset('chemistry');
                        }}
                        className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                          dockTab === 'chemistry' ? 'bg-[#0D9488] text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Колбы, бюретка и перегонка
                      </button>
                      <button
                        type="button"
                        onClick={() => setDockTab('view')}
                        className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                          dockTab === 'view' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Векторы и сброс
                      </button>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-300">
                      <span>
                        F = <strong className="text-sky-400">{blindMode ? '??.?? Н' : `${liveDynoForceN.toFixed(2)} Н`}</strong>
                      </span>
                      <span>
                        Δx = <strong className="text-emerald-400">{blindMode ? '??.? мм' : `${liveExtensionMm.toFixed(1)} мм`}</strong>
                      </span>
                      <span>
                        pH = <strong className="text-amber-400">{blindMode ? '?.??' : chemState.ph.toFixed(2)}</strong>
                      </span>
                    </div>
                  </div>

                  {dockTab === 'physics' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div>
                        <div className="flex justify-between mb-1 text-slate-300">
                          <span>Масса гири m</span>
                          <span className="font-mono tabular-nums text-white">{(massKg * 1000).toFixed(0)} г</span>
                        </div>
                        <input
                          type="range"
                          min={0.05}
                          max={1.0}
                          step={0.05}
                          value={massKg}
                          onChange={(e) => setMassKg(parseFloat(e.target.value))}
                          className="w-full accent-blue-500"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between mb-1 text-slate-300">
                          <span>Жёсткость k₁</span>
                          <span className="font-mono tabular-nums text-white">{stiffness1} Н/м</span>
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
                          <span>Соединение пружин</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          {(
                            [
                              { id: 'single', label: '1' },
                              { id: 'parallel', label: 'k₁+k₂' },
                              { id: 'series', label: 'Посл.' },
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
                              {GRAVITY_PRESETS[pid].label}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => handlePluckSpring(0.65)}
                          className="w-full py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs cursor-pointer"
                        >
                          Оттянуть и отпустить груз
                        </button>
                      </div>
                    </div>
                  )}

                  {dockTab === 'chemistry' && (
                    <div className="space-y-3 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-800">
                        <span className="text-[11px] text-slate-400 mr-1">Быстрые реакции:</span>
                        <button
                          type="button"
                          onClick={() => handleQuickMixReaction('Na', 'water')}
                          className="px-2.5 py-1.5 rounded-md bg-gradient-to-r from-amber-500 to-pink-600 hover:from-amber-400 hover:to-pink-500 text-white font-semibold text-[11px] cursor-pointer flex items-center gap-1 shadow-sm"
                        >
                          <Flame className="w-3 h-3" />
                          <span>Смешать Na + H₂O</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTriggerExplosion(1.45, '#FACC15', '#EC4899')}
                          className="px-2.5 py-1.5 rounded-md bg-red-600 hover:bg-red-500 text-white font-semibold text-[11px] cursor-pointer flex items-center gap-1 shadow-sm"
                          title="Виртуальная 3D-детонация водорода (безопасная симуляция)"
                        >
                          <Zap className="w-3 h-3" />
                          <span>Взрыв!</span>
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
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div className="space-y-1.5">
                        <div className="text-slate-300">Опыт в колбе</div>
                        <div className="grid grid-cols-3 gap-1">
                          {(
                            [
                              { id: 'titration', label: 'Титр.' },
                              { id: 'carbonate_gas', label: 'Газ CO₂↑' },
                              { id: 'copper_complex', label: 'Медь [Cu]' },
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
                          <span>Из бюретки (V)</span>
                          <span className="font-mono tabular-nums text-white">{addedReagentMl.toFixed(1)} мл</span>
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
                            +1 мл
                          </button>
                          <button
                            type="button"
                            onClick={() => setAutoDrip((p) => !p)}
                            className={`flex-1 py-1 rounded text-[11px] font-medium cursor-pointer flex items-center justify-center gap-1 ${
                              autoDrip ? 'bg-amber-600 text-white' : 'bg-teal-600 hover:bg-teal-500 text-white'
                            }`}
                          >
                            <Droplets className="w-3 h-3" />
                            <span>{autoDrip ? 'Стоп' : 'Капать'}</span>
                          </button>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between mb-1 text-slate-300">
                          <span>Нагрев плитки T</span>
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
                          <span className="flex items-center gap-1">
                            <Flame className="w-3 h-3 text-amber-400" />
                            {temperatureC > 55 ? 'Испарение' : 'Норма'}
                          </span>
                          <span>{stirrerRpm} об/м</span>
                        </div>
                      </div>

                      {chemExperiment === 'titration' ? (
                        <div className="space-y-1.5">
                          <div className="text-slate-300">Кислота и индикатор</div>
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
                                { id: 'phenolphthalein', label: 'ФФ' },
                                { id: 'bromothymol', label: 'БТС' },
                                { id: 'methyl_orange', label: 'МО' },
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

                  {dockTab === 'view' && (
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                      <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                        <input
                          type="checkbox"
                          checked={showForceVectors}
                          onChange={(e) => setShowForceVectors(e.target.checked)}
                          className="rounded"
                        />
                        <span>3D-векторы сил (F_тяж и F_упр)</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <span>Мешалка:</span>
                        <input
                          type="range"
                          min={0}
                          max={900}
                          step={60}
                          value={stirrerRpm}
                          onChange={(e) => setStirrerRpm(parseInt(e.target.value, 10))}
                          className="w-28"
                        />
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
                          setAutoDrip(false);
                          elementFxRef.current.overrideTimer = 0;
                          elementFxRef.current.hasPrecipitate = false;
                          elementFxRef.current.flameTimer = 0;
                          handleSelectCameraPreset('overview');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Сбросить 3D-стенд</span>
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
                    · {archiSource === 'ai' ? 'Синтезировано Архи' : 'Верифицированный расчёт СИ'}
                  </span>
                </div>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {archiSpec.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() =>
                  onOpenAiTeacher(
                    `Разбери со мной подробнее мой 3D-эксперимент «${archiSpec.title}» (${archiSpec.summary}). Объясни вывод формулы и задай проверочный вопрос.`
                  )
                }
                className="px-3.5 py-2 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <BrainCircuit className="w-3.5 h-3.5" />
                <span>Обсудить с Архи</span>
              </button>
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
                <strong className="text-amber-600 dark:text-amber-400">Ограничения модели:</strong>{' '}
                {archiSpec.limitsNote}
              </span>
              {archiSpec.sources.length > 0 && (
                <span className="font-mono">Источники: {archiSpec.sources.join(' · ')}</span>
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
                Таблица Менделеева — опустите элемент в 3D-колбу
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleQuickMixReaction('Na', 'water')}
                className="px-3 py-1 rounded-md text-xs font-semibold bg-gradient-to-r from-amber-500 to-pink-600 hover:from-amber-400 hover:to-pink-500 text-white flex items-center gap-1 cursor-pointer shadow-sm"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Смешать Na + H₂O</span>
              </button>
              <button
                type="button"
                onClick={() => handleTriggerExplosion(1.55, '#FB923C', '#EC4899')}
                className="px-2.5 py-1 rounded-md text-xs font-semibold bg-red-600 hover:bg-red-500 text-white flex items-center gap-1 cursor-pointer shadow-sm mr-1"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Взрыв!</span>
              </button>

              {(Object.keys(REACTION_MEDIA) as ReactionMediumId[]).map((mid) => {
                const m = REACTION_MEDIA[mid];
                return (
                  <button
                    key={mid}
                    type="button"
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
                {showPeriodicTable ? 'Свернуть' : 'Открыть'}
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
                        title={`${el.z} ${el.nameRu} (${el.symbol}) — кликните или перетащите в 3D-колбу`}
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
                          {el.nameRu}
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
                            {selectedElement.nameRu}
                          </div>
                          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                            {selectedElement.mass.toFixed(2)} а.е.м. · e⁻: {selectedElement.shells.join('-')}
                          </div>
                        </div>
                      </div>
                    </div>
                    <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                      {selectedElement.reactivityNote}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleDropElementIntoFlask(selectedElement)}
                      className="w-full py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white font-semibold cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      <span>Опустить {selectedElement.symbol} в {REACTION_MEDIA[selectedMedium].formula}</span>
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
                              `Объясни механизм химической реакции «${lastDropOutcome.title}»: ${lastDropOutcome.equation}. Почему выделяется/меняется цвет или газ и какие степени окисления меняются?`
                            )
                          }
                          className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <span>Разобрать с Архи</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="h-full flex items-center justify-center text-center py-6 text-[#64748B] dark:text-[#94A3B8]">
                      Кликните на любой элемент в таблице Менделеева (например, <strong>Na</strong>, <strong>K</strong>, <strong>Fe</strong>, <strong>Cu</strong> или <strong>Mg</strong>) или перетащите его прямо в 3D-колбу!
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
                  <span>Телеметрия 3D-приборов</span>
                </div>
                <span className="text-xs font-mono text-[#64748B] dark:text-[#848077]">
                  {GRAVITY_PRESETS[gravityPlanet].label} · g = {gravityG.toFixed(2)} м/с²
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="text-[#64748B] dark:text-[#848077]">Динамометр F</div>
                  <div className="text-xl font-mono font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums mt-0.5">
                    {blindMode ? '??.??' : springEq.weightForceN.toFixed(2)}{' '}
                    <span className="text-xs font-normal text-[#64748B]">Н</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="text-[#64748B] dark:text-[#848077]">Удлинение Δx</div>
                  <div className="text-xl font-mono font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums mt-0.5">
                    {blindMode ? '??.?' : springEq.extensionMm.toFixed(1)}{' '}
                    <span className="text-xs font-normal text-[#64748B]">мм</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="text-[#64748B] dark:text-[#848077]">Эффективная k_eff</div>
                  <div className="text-lg font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums mt-0.5">
                    {blindMode ? '??.?' : springEq.effectiveK.toFixed(1)}{' '}
                    <span className="text-xs font-normal text-[#64748B]">Н/м</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="text-[#64748B] dark:text-[#848077]">Период пружины T</div>
                  <div className="text-lg font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums mt-0.5">
                    {blindMode ? '?.??' : springEq.periodSeconds.toFixed(2)}{' '}
                    <span className="text-xs font-normal text-[#64748B]">с</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B] dark:text-[#848077] font-mono">Уравнение колбы</span>
                  <span className="font-mono font-semibold text-[#0D9488] dark:text-[#48B89A]">
                    pH {blindMode ? '?.??' : chemState.ph.toFixed(2)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] font-mono text-[11px] text-[#0F172A] dark:text-[#F4F1EA]">
                  {chemState.reactionEquation}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 p-5 sm:p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#262A33] pb-3">
              <div>
                <div className="text-xs font-mono uppercase tracking-wider text-[#D97706] dark:text-[#E5AE63]">
                  Протокол мышления · Предскажи → Проверь в 3D → Объясни
                </div>
                <h3 className="text-lg font-serif font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
                  {currentMission.title}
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
              {currentMission.question}
            </p>
            <p className="text-xs text-[#64748B] dark:text-[#848077]">
              Подсказка: {currentMission.promptHint}
            </p>

            <div className="space-y-2">
              {currentMission.options.map((opt, idx) => {
                const chosen = selectedOptIdx === idx;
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
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {currentMission.numericPrompt && (
                <div>
                  <label className="block font-medium text-[#475569] dark:text-[#B8B3A8] mb-1">
                    {currentMission.numericPrompt.label} ({currentMission.numericPrompt.unit})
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
                    placeholder={`Например: ${currentMission.numericPrompt.expectedValue}`}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA] font-mono"
                  />
                </div>
              )}

              <div className={currentMission.numericPrompt ? '' : 'sm:col-span-2'}>
                <label className="block font-medium text-[#475569] dark:text-[#B8B3A8] mb-1">
                  Кратко запишите почему (своё объяснение)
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
                  placeholder="Потому что..."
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
                <span>Проверить гипотезу на 3D-стенде</span>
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
                        {currentMission.options[selectedOptIdx]?.diagnosis}
                      </span>
                    </div>
                    {numericEvaluation && (
                      <div className="font-mono text-[11px] text-[#475569] dark:text-[#B8B3A8] pl-6">
                        Ваш расчёт: <strong>{numericEvaluation.parsed} {numericEvaluation.unit}</strong> · Эталон:{' '}
                        <strong className={numericEvaluation.ok ? 'text-emerald-600' : 'text-amber-600'}>
                          {numericEvaluation.expectedValue} {numericEvaluation.unit}
                        </strong>
                      </div>
                    )}
                    <div className="pl-6 pt-1 text-[#475569] dark:text-[#B8B3A8]">
                      <ScientificMarkdown content={currentMission.firstPrinciplesDerivation} />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAiTeacher(
                        `Проверь моё рассуждение по задаче "${currentMission.title}": моя гипотеза — "${
                          selectedOptIdx !== undefined ? currentMission.options[selectedOptIdx]?.label : ''
                        }". Моё объяснение: "${studentReasoningNotes[currentMission.id] || 'без записи'}".`
                      )
                    }
                    className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>Разобрать с Архи</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setMissionIdx((prev) => (prev + 1) % LAB3D_THINKING_MISSIONS.length)}
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8] cursor-pointer"
                  >
                    Следующая миссия →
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
