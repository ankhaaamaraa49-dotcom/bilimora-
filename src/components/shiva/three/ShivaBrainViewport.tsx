import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import type { ShivaAgentId, ShivaBrainLevel } from '../../../types/shiva.ts';
import {
  addStudioSoftboxes,
  createCorticalBumpTexture,
  createCorticalNormalMap,
  createGlowSpriteTexture,
  createLabDeckTexture,
  createRadialShadowTexture,
  createShivaStudioRenderer,
  disposeObjectTree,
  scheduleNextLoopFrame,
} from './shiva3dShared.ts';
import { useLanguage } from '../../../i18n/LanguageContext.tsx';
import {
  SHIVA_BRAIN_LEVEL_META,
  getLocalizedBrainInspectable,
} from '../../../i18n/shivaTranslations.ts';

interface BrainInspectable {
  id: string;
  level: ShivaBrainLevel;
  title: string;
  subtitle: string;
  description: string;
}

const LEVEL_META: Record<
  ShivaBrainLevel,
  {
    code: string;
    label: string;
    camDistance: number;
    target: [number, number, number];
    hint: string;
  }
> = {
  1: {
    code: 'Уровень 1 · Весь мозг',
    label: 'Весь мозг',
    camDistance: 5.0,
    target: [0, 0.08, 0],
    hint: 'Многослойная кора с бороздами, гиппокамп, мозолистое тело, пучки белого вещества, мозжечок и колебания коры.',
  },
  2: {
    code: 'Уровень 2 · Области мозга',
    label: 'Области мозга',
    camDistance: 3.8,
    target: [0, 0.12, 0],
    hint: 'Функциональные домены в геодезических каркасах: рассуждение, память, сенсорика, рефлексия и моторика.',
  },
  3: {
    code: 'Уровень 3 · Нейросеть',
    label: 'Нейронная сеть',
    camDistance: 2.65,
    target: [0.05, 0.18, 0.05],
    hint: 'Кристаллические ретрансляторы, объёмные магистральные фасцикулы и 40 импульсов потенциала действия.',
  },
  4: {
    code: 'Уровень 4 · Нейроны',
    label: 'Нейроны',
    camDistance: 1.5,
    target: [0.22, 0.25, 0.15],
    hint: 'Пирамидальные сомы с ядрышком, ветвящиеся дендриты с шипиками, миелиновые муфты и перехваты Ранвье.',
  },
  5: {
    code: 'Уровень 5 · Синапсы',
    label: 'Синапсы',
    camDistance: 0.85,
    target: [0.36, 0.28, 0.24],
    hint: 'Синаптическая щель с митохондриями, активной зоной, пентамерными ионными каналами и везикулами.',
  },
};

const REGION_SPECS = [
  {
    id: 'prefrontal',
    title: 'Префронтальная кора рассуждений',
    pos: [0, 0.34, 0.78] as [number, number, number],
    size: 0.35,
    color: '#2563EB',
    desc: 'Отвечает за формулировку гипотез, планирование действий и логический вывод.',
  },
  {
    id: 'temporal_l',
    title: 'Левый центр памяти',
    pos: [-0.7, 0.02, 0.05] as [number, number, number],
    size: 0.32,
    color: '#7C3AED',
    desc: 'Индексирует посещённые зоны мира, встречи с животными и историю диалогов.',
  },
  {
    id: 'temporal_r',
    title: 'Правый ассоциативный сектор',
    pos: [0.7, 0.02, 0.05] as [number, number, number],
    size: 0.32,
    color: '#4F46E5',
    desc: 'Сопоставляет наблюдения мира с научными концепциями и моделями.',
  },
  {
    id: 'sensory',
    title: 'Сенсорно-наблюдательный узел',
    pos: [0, 0.6, -0.18] as [number, number, number],
    size: 0.33,
    color: '#0284C7',
    desc: 'Обработка виртуального зрения, погоды, угроз (волки/медведи) и дистанций.',
  },
  {
    id: 'reflection',
    title: 'Зона рефлексии и любознательности',
    pos: [0, 0.15, -0.66] as [number, number, number],
    size: 0.31,
    color: '#D97706',
    desc: 'Инициирует исследовательские вопросы и гипотезы.',
  },
  {
    id: 'cerebellum',
    title: 'Моторно-координационный блок',
    pos: [0, -0.5, -0.52] as [number, number, number],
    size: 0.29,
    color: '#059669',
    desc: 'Синхронизирует траекторию движения к пеньку, посадку и кинематику тела.',
  },
];

function createHemisphereGeometry(side: -1 | 1): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.95, 86, 66);
  const posAttr = geo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);

  const sulcusColor = new THREE.Color('#1E3A8A');
  const midColor = new THREE.Color('#2563EB');
  const gyrusColor = new THREE.Color('#60A5FA');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    let vx = posAttr.getX(i);
    let vy = posAttr.getY(i);
    let vz = posAttr.getZ(i);

    if (vx * side < 0.09) {
      vx = THREE.MathUtils.lerp(vx, side * 0.05, 0.82);
    }

    const frontalTaper = vz > 0.22 ? 1 - (vz - 0.22) * 0.19 : 1;
    const occipitalTaper = vz < -0.35 ? 1 - (-0.35 - vz) * 0.12 : 1;
    const temporalBulge =
      vy < 0.08 && vz > -0.22 && vz < 0.52 && vx * side > 0.28
        ? 0.17 * Math.cos(((vz - 0.14) / 0.45) * Math.PI * 0.5)
        : 0;
    const baseFlatten = vy < -0.3 ? 1 - Math.abs(vy + 0.3) * 0.28 : 1;

    // 3-octave domain-warped sulci & gyri folds
    const wx = vx + 0.26 * Math.sin(vy * 4.6 + vz * 3.1);
    const wy = vy + 0.26 * Math.cos(vz * 4.4 - vx * 3.7);
    const wz = vz + 0.26 * Math.sin(vx * 4.2 + vy * 3.9);

    const ridge1 = Math.abs(Math.sin(wx * 5.9 + wz * 4.5));
    const ridge2 = Math.abs(Math.cos(wy * 6.4 - wz * 5.2));
    const ridge3 = Math.abs(Math.sin((wx - wy + wz) * 9.8));
    const foldHeight = (1 - ridge1) * 0.48 + (1 - ridge2) * 0.34 + (1 - ridge3) * 0.18;
    const radialDisp = 0.93 + foldHeight * 0.115;

    vx = (vx * 0.72 * frontalTaper * occipitalTaper + side * temporalBulge) * radialDisp;
    vy = vy * 0.87 * baseFlatten * radialDisp;
    vz = vz * 1.22 * radialDisp;

    posAttr.setXYZ(i, vx, vy, vz);

    if (foldHeight < 0.45) {
      tmpColor.copy(sulcusColor).lerp(midColor, foldHeight / 0.45);
    } else {
      tmpColor.copy(midColor).lerp(gyrusColor, (foldHeight - 0.45) / 0.55);
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function createCerebellumGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.45, 52, 38);
  const posAttr = geo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    let vx = posAttr.getX(i);
    let vy = posAttr.getY(i);
    let vz = posAttr.getZ(i);
    const folia = 1 + 0.085 * Math.sin(vy * 42.0);
    const vermisPinch = Math.abs(vx) < 0.16 ? 0.85 : 1.05;
    vx *= 1.32 * folia;
    vy *= 0.74 * vermisPinch * folia;
    vz *= 0.92 * vermisPinch * folia;
    posAttr.setXYZ(i, vx, vy, vz);
  }
  geo.computeVertexNormals();
  return geo;
}

function createPyramidalSomaGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.0, -0.048),
    new THREE.Vector2(0.048, -0.036),
    new THREE.Vector2(0.056, -0.012),
    new THREE.Vector2(0.04, 0.022),
    new THREE.Vector2(0.016, 0.056),
    new THREE.Vector2(0.0, 0.075),
  ];
  return new THREE.LatheGeometry(profile, 22);
}

interface ShivaBrainViewportProps {
  agentId: ShivaAgentId;
  onSelectAgent?: (id: ShivaAgentId) => void;
  isLiveAiComputing: boolean;
  lastExecutionLabel?: string;
  modeTitle: string;
}

export const ShivaBrainViewport: React.FC<ShivaBrainViewportProps> = ({
  agentId,
  isLiveAiComputing,
  lastExecutionLabel,
  modeTitle,
}) => {
  const { lang, tr } = useLanguage();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [level, setLevel] = useState<ShivaBrainLevel>(1);
  const [autoLodOnZoom, setAutoLodOnZoom] = useState<boolean>(true);
  const [selectedNode, setSelectedNode] = useState<BrainInspectable | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [studioTheme, setStudioTheme] = useState<'dark' | 'light'>('dark');
  const [webGlUnavailable, setWebGlUnavailable] = useState(false);

  const stateRef = useRef({
    agentId,
    level,
    autoLodOnZoom,
    isLiveAiComputing,
    studioTheme: 'dark' as 'dark' | 'light',
    cameraFlying: false,
    targetCamDistance: LEVEL_META[1].camDistance,
    targetLook: new THREE.Vector3(...LEVEL_META[1].target),
  });

  useEffect(() => {
    stateRef.current.agentId = agentId;
  }, [agentId]);

  useEffect(() => {
    stateRef.current.autoLodOnZoom = autoLodOnZoom;
  }, [autoLodOnZoom]);

  useEffect(() => {
    stateRef.current.isLiveAiComputing = isLiveAiComputing;
  }, [isLiveAiComputing]);

  useEffect(() => {
    stateRef.current.studioTheme = studioTheme;
  }, [studioTheme]);

  const jumpToLevel = (nextLevel: ShivaBrainLevel) => {
    setLevel(nextLevel);
    stateRef.current.level = nextLevel;
    stateRef.current.targetCamDistance = LEVEL_META[nextLevel].camDistance;
    stateRef.current.targetLook.set(...LEVEL_META[nextLevel].target);
    stateRef.current.cameraFlying = true;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createShivaStudioRenderer(container);
    if (!studio) {
      setWebGlUnavailable(true);
      return;
    }
    const { renderer, isSoftwareGl, envMap, cleanupEnv } = studio;
    const scene = new THREE.Scene();
    const bgDark = new THREE.Color('#040814');
    const bgLight = new THREE.Color('#F1F5F9');
    scene.background = bgDark.clone();
    scene.fog = new THREE.FogExp2('#040814', 0.036);
    if (envMap) scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(container.clientWidth, 320) / Math.max(container.clientHeight, 260),
      0.04,
      40
    );
    camera.position.set(2.3, 1.15, 4.45);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.55;
    controls.maxDistance = 8.2;
    controls.target.set(0, 0.08, 0);
    controls.update();

    controls.addEventListener('start', () => {
      stateRef.current.cameraFlying = false;
    });

    // Three-point Bioluminescent Gallery Lighting + Area Softboxes
    const hemi = new THREE.HemisphereLight('#BFDBFE', '#0B1120', 0.85);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#F0F9FF', 2.05);
    key.position.set(4, 5.5, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight('#818CF8', 0.92);
    fill.position.set(-4, -1.5, 3);
    scene.add(fill);
    const rim = new THREE.DirectionalLight('#22D3EE', 2.45);
    rim.position.set(-3.5, 2.5, -4.5);
    scene.add(rim);

    const softboxes = addStudioSoftboxes(scene, isSoftwareGl, 'dark');

    const coreLight = new THREE.PointLight('#38BDF8', 2.6, 5.2, 1.4);
    coreLight.position.set(0, 0.15, 0);
    scene.add(coreLight);

    // Calibrated Optical Specimen Pedestal + 4 Laser Emitter Calibrators + Rising Scan Ring
    const deckDarkTex = createLabDeckTexture(renderer, '#38BDF8', 'dark');
    const deckLightTex = createLabDeckTexture(renderer, '#2563EB', 'light');
    const pedestalGroup = new THREE.Group();
    pedestalGroup.position.y = -1.62;
    const deckMeshMat = new THREE.MeshPhysicalMaterial({
      map: deckDarkTex,
      roughness: 0.22,
      metalness: 0.36,
      clearcoat: 0.92,
      clearcoatRoughness: 0.1,
    });
    const deckMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.92, 0.08, 64),
      deckMeshMat
    );
    pedestalGroup.add(deckMesh);

    const bezelRingMat = new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: new THREE.Color('#0284C7'),
      emissiveIntensity: 1.25,
      metalness: 0.88,
      roughness: 0.18,
    });
    const bezelRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.755, 0.016, 12, 64),
      bezelRingMat
    );
    bezelRing.rotation.x = Math.PI / 2;
    bezelRing.position.y = 0.04;
    pedestalGroup.add(bezelRing);

    const emitterMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.88, roughness: 0.22 });
    const laserPinMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let e = 0; e < 4; e++) {
      const ang = (e / 4) * Math.PI * 2 + Math.PI / 4;
      const ex = Math.cos(ang) * 1.6;
      const ez = Math.sin(ang) * 1.6;
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.06, 0.08, 12), emitterMat);
      pod.position.set(ex, 0.07, ez);
      pedestalGroup.add(pod);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.016, 0.85, 8), laserPinMat);
      beam.position.set(ex * 0.8, 0.42, ez * 0.8);
      beam.lookAt(0, 1.5, 0);
      beam.rotateX(Math.PI / 2);
      pedestalGroup.add(beam);
    }

    const optScanRingMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const optScanRing = new THREE.Mesh(new THREE.RingGeometry(1.36, 1.41, 64), optScanRingMat);
    optScanRing.rotation.x = -Math.PI / 2;
    optScanRing.position.y = 0.45;
    pedestalGroup.add(optScanRing);

    const shadowTex = createRadialShadowTexture();
    const brainShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.6),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 })
    );
    brainShadow.rotation.x = -Math.PI / 2;
    brainShadow.position.y = 0.044;
    pedestalGroup.add(brainShadow);
    scene.add(pedestalGroup);

    const brainRoot = new THREE.Group();
    scene.add(brainRoot);

    const clickableMeshes: THREE.Object3D[] = [];

    const brainOscUniforms = {
      uOscTime: { value: 0 },
      uOscAmp: { value: 0.048 },
      uOscFreq: { value: 1.0 },
      uWaveColor: { value: new THREE.Color('#38BDF8') },
    };

    const attachBrainOscillation = (
      mat: THREE.Material,
      cacheKey: string,
      ampScale: number = 1.0,
      withEmissiveWave: boolean = false
    ) => {
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uOscTime = brainOscUniforms.uOscTime;
        shader.uniforms.uOscAmp = brainOscUniforms.uOscAmp;
        shader.uniforms.uOscFreq = brainOscUniforms.uOscFreq;
        shader.uniforms.uWaveColor = brainOscUniforms.uWaveColor;

        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
            uniform float uOscTime;
            uniform float uOscAmp;
            uniform float uOscFreq;
            varying vec3 vBrainPos;
            varying float vOscWave;`
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            vec3 oscDir = normalize(position + vec3(0.0001));
            float oscWave1 = sin(position.x * 5.0 + uOscTime * 3.2 * uOscFreq) * cos(position.z * 4.6 - uOscTime * 2.5 * uOscFreq);
            float oscWave2 = sin(position.y * 6.5 + uOscTime * 3.9 * uOscFreq) * 0.55;
            float oscRadial = sin(length(position) * 8.4 - uOscTime * 4.6 * uOscFreq) * 0.45;
            float combinedWave = oscWave1 + oscWave2 + oscRadial;
            float oscDisp = combinedWave * uOscAmp * ${ampScale.toFixed(2)};
            transformed += oscDir * oscDisp;
            transformed.x += sin(position.y * 3.6 + uOscTime * 2.2 * uOscFreq) * uOscAmp * 0.32;
            transformed.z += cos(position.x * 3.4 - uOscTime * 2.0 * uOscFreq) * uOscAmp * 0.32;
            vBrainPos = transformed;
            vOscWave = combinedWave;`
          );

        if (withEmissiveWave) {
          shader.fragmentShader = shader.fragmentShader
            .replace(
              '#include <common>',
              `#include <common>
              uniform float uOscTime;
              uniform float uOscFreq;
              uniform vec3 uWaveColor;
              varying vec3 vBrainPos;
              varying float vOscWave;`
            )
            .replace(
              '#include <emissivemap_fragment>',
              `#include <emissivemap_fragment>
              float sweep = 0.5 + 0.5 * sin(vBrainPos.z * 4.2 - uOscTime * 3.2 * uOscFreq + vBrainPos.y * 2.4);
              float crest = smoothstep(0.2, 1.3, vOscWave) * 0.62 + pow(sweep, 3.6) * 0.52;
              vec3 viewDirFrag = normalize(vViewPosition);
              float fresnel = pow(1.0 - max(dot(normalize(normal), viewDirFrag), 0.0), 2.8);
              totalEmissiveRadiance += uWaveColor * (crest + fresnel * 0.78);`
            );
        }
      };
      mat.customProgramCacheKey = () => cacheKey;
    };

    // --- LAYER 1: HIGH-RES HEMISPHERES, HIPPOCAMPUS, AMYGDALA, CORONA RADIATA, PIAL VESSELS, CEREBELLUM & STEM ---
    const fullBrainGroup = new THREE.Group();
    brainRoot.add(fullBrainGroup);

    const corticalBumpTex = createCorticalBumpTexture(renderer);
    const corticalNormalTex = createCorticalNormalMap(renderer);

    const lobeMat = new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      vertexColors: true,
      emissive: new THREE.Color('#1D4ED8'),
      emissiveIntensity: 0.22,
      normalMap: corticalNormalTex,
      normalScale: new THREE.Vector2(1.05, 1.05),
      bumpMap: corticalBumpTex,
      bumpScale: 0.042,
      roughness: 0.18,
      metalness: 0.08,
      sheen: 0.9,
      sheenColor: new THREE.Color('#93C5FD'),
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: 0.76,
      depthWrite: true,
    });
    attachBrainOscillation(lobeMat, 'shiva-brain-lobe-osc-v4', 1.0, true);

    const wireBrainMat = new THREE.MeshBasicMaterial({
      color: '#1D4ED8',
      wireframe: true,
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
    });
    attachBrainOscillation(wireBrainMat, 'shiva-brain-wire-osc-v3', 1.03, false);

    const subCortexMat = new THREE.MeshPhysicalMaterial({
      color: '#1E40AF',
      emissive: new THREE.Color('#2563EB'),
      emissiveIntensity: 0.3,
      roughness: 0.28,
      metalness: 0.16,
      clearcoat: 0.8,
      transparent: true,
      opacity: 0.88,
    });
    attachBrainOscillation(subCortexMat, 'shiva-brain-sub-osc-v3', 0.55, false);

    const hemispherePivots: Array<{ group: THREE.Group; side: -1 | 1 }> = [];

    ([-1, 1] as const).forEach((side) => {
      const hemiPivot = new THREE.Group();
      hemiPivot.position.set(side * 0.42, 0.16, 0);

      const hemiGeo = createHemisphereGeometry(side);
      const hemiMesh = new THREE.Mesh(hemiGeo, lobeMat);
      hemiMesh.userData.inspectable = {
        id: `hemisphere-${side < 0 ? 'l' : 'r'}`,
        level: 1,
        title: side < 0 ? 'Левое полушарие (Аналитика)' : 'Правое полушарие (Синтез)',
        subtitle: 'Уровень 1 · Весь мозг',
        description:
          'Трёхмерная кортикальная кора с трёхоктавным рельефом борозд и непрерывной волной активности.',
      } satisfies BrainInspectable;
      hemiMesh.layers.enable(1);
      clickableMeshes.push(hemiMesh);
      hemiPivot.add(hemiMesh);

      const wireOverlay = new THREE.Mesh(hemiGeo, wireBrainMat);
      wireOverlay.scale.setScalar(1.007);
      hemiPivot.add(wireOverlay);

      // Internal White-Matter Fiber Tracts & Hippocampus C-Arch inside each hemisphere
      const tractMat = new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: new THREE.Color('#0284C7'),
        emissiveIntensity: 0.65,
        roughness: 0.25,
        transparent: true,
        opacity: 0.72,
      });
      const hippoCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * -0.1, 0.18, -0.22),
        new THREE.Vector3(side * 0.14, 0.02, -0.34),
        new THREE.Vector3(side * 0.22, -0.18, -0.08),
        new THREE.Vector3(side * 0.14, -0.16, 0.26),
      ]);
      hemiPivot.add(new THREE.Mesh(new THREE.TubeGeometry(hippoCurve, 26, 0.042, 10, false), tractMat));

      const amygdala = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), tractMat);
      amygdala.position.set(side * 0.14, -0.16, 0.3);
      hemiPivot.add(amygdala);

      // Arcuate Fasciculus bridging frontal-temporal-occipital lobes
      const fasciculusCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.08, 0.15, 0.56),
        new THREE.Vector3(side * 0.18, 0.42, 0.05),
        new THREE.Vector3(side * 0.14, 0.18, -0.58),
      ]);
      hemiPivot.add(new THREE.Mesh(new THREE.TubeGeometry(fasciculusCurve, 24, 0.024, 8, false), tractMat));

      // Cortical pial micro-vessels hugging the lateral outer surface
      const vesselMat = new THREE.MeshStandardMaterial({
        color: '#E11D48',
        emissive: new THREE.Color('#BE123C'),
        emissiveIntensity: 0.48,
        roughness: 0.28,
        transparent: true,
        opacity: 0.68,
      });
      for (let v = 0; v < 4; v++) {
        const zStart = -0.55 + v * 0.36;
        const vesselCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.52, -0.28, zStart),
          new THREE.Vector3(side * 0.68, 0.05, zStart + 0.14),
          new THREE.Vector3(side * 0.56, 0.42, zStart + 0.08),
          new THREE.Vector3(side * 0.32, 0.68, zStart - 0.06),
        ]);
        hemiPivot.add(new THREE.Mesh(new THREE.TubeGeometry(vesselCurve, 18, 0.0085, 6, false), vesselMat));
      }

      // Radiating Corona Radiata white-matter fan (12 tracts per hemisphere)
      const coronaMat = new THREE.MeshBasicMaterial({
        color: '#7DD3FC',
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      for (let f = 0; f < 12; f++) {
        const fanAngle = (f / 11 - 0.5) * 1.95;
        const fanCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * -0.18, -0.08, -0.05),
          new THREE.Vector3(side * (0.12 + Math.abs(Math.cos(fanAngle)) * 0.14), 0.22, Math.sin(fanAngle) * 0.35),
          new THREE.Vector3(side * (0.34 + Math.cos(fanAngle * 0.7) * 0.12), 0.52, Math.sin(fanAngle) * 0.78),
        ]);
        hemiPivot.add(new THREE.Mesh(new THREE.TubeGeometry(fanCurve, 14, 0.006, 5, false), coronaMat));
      }

      fullBrainGroup.add(hemiPivot);
      hemispherePivots.push({ group: hemiPivot, side });
    });

    // Corpus Callosum Arch & Bi-Lobed Thalamus
    const callosumCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, 0.16, 0.36),
      new THREE.Vector3(-0.16, 0.36, 0.12),
      new THREE.Vector3(0, 0.41, -0.04),
      new THREE.Vector3(0.16, 0.36, 0.12),
      new THREE.Vector3(0.34, 0.16, 0.36),
    ]);
    fullBrainGroup.add(new THREE.Mesh(new THREE.TubeGeometry(callosumCurve, 34, 0.082, 16, false), subCortexMat));

    const thalamusMat = new THREE.MeshPhysicalMaterial({
      color: '#4F46E5',
      emissive: new THREE.Color('#6366F1'),
      emissiveIntensity: 0.72,
      roughness: 0.2,
      clearcoat: 0.92,
    });
    [-0.14, 0.14].forEach((tx) => {
      const th = new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 18), thalamusMat);
      th.scale.set(0.85, 0.72, 1.35);
      th.position.set(tx, 0.04, -0.05);
      fullBrainGroup.add(th);
    });

    // Sculpted Foliated Cerebellum & Detailed Pons-Medulla Brainstem
    const cereb = new THREE.Mesh(createCerebellumGeometry(), subCortexMat);
    cereb.position.set(0, -0.58, -0.58);
    fullBrainGroup.add(cereb);

    const stemProfile = [
      new THREE.Vector2(0.052, -0.5),
      new THREE.Vector2(0.088, -0.25),
      new THREE.Vector2(0.185, 0.05),
      new THREE.Vector2(0.145, 0.25),
      new THREE.Vector2(0.155, 0.44),
      new THREE.Vector2(0.02, 0.48),
    ];
    const stem = new THREE.Mesh(new THREE.LatheGeometry(stemProfile, 26), subCortexMat);
    stem.position.set(0, -0.92, -0.24);
    stem.rotation.x = 0.28;
    fullBrainGroup.add(stem);

    // Calibrated Equatorial Gimbal Rings
    const gimbalRings: Array<{ mesh: THREE.Mesh; baseTiltX: number; baseTiltZ: number; speed: number }> = [];
    const gimbalMat = new THREE.MeshStandardMaterial({
      color: '#3B82F6',
      emissive: new THREE.Color('#2563EB'),
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.2,
      transparent: true,
      opacity: 0.34,
    });
    [
      { rad: 1.44, tiltX: Math.PI / 2 - 0.16, tiltZ: 0.12, speed: 0.22 },
      { rad: 1.56, tiltX: Math.PI / 2 + 0.24, tiltZ: -0.2, speed: -0.16 },
    ].forEach((gr) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(gr.rad, 0.007, 10, 96), gimbalMat);
      ring.position.y = 0.05;
      ring.rotation.set(gr.tiltX, 0, gr.tiltZ);
      fullBrainGroup.add(ring);
      gimbalRings.push({ mesh: ring, baseTiltX: gr.tiltX, baseTiltZ: gr.tiltZ, speed: gr.speed });
    });

    // Ambient Synaptic Field Particles
    const particleCount = 380;
    const particlePos = new Float32Array(particleCount * 3);
    const particleBasePos = new Float32Array(particleCount * 3);
    const particlePhase = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const r = 0.3 + Math.random() * 1.04;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const px = r * Math.sin(phi) * Math.cos(theta) * 0.92;
      const py = r * Math.cos(phi) * 0.8 + 0.1;
      const pz = r * Math.sin(phi) * Math.sin(theta) * 1.22;
      particlePos[i * 3] = px;
      particlePos[i * 3 + 1] = py;
      particlePos[i * 3 + 2] = pz;
      particleBasePos[i * 3] = px;
      particleBasePos[i * 3 + 1] = py;
      particleBasePos[i * 3 + 2] = pz;
      particlePhase[i] = Math.random() * Math.PI * 2;
    }
    const glowSpriteTex = createGlowSpriteTexture();
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
    const particleMat = new THREE.PointsMaterial({
      color: '#1D4ED8',
      size: 0.056,
      map: glowSpriteTex,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    brainRoot.add(new THREE.Points(particleGeo, particleMat));

    // --- LAYER 2: DUAL-LAYER GEODESIC BRAIN REGIONS ---
    const regionsGroup = new THREE.Group();
    brainRoot.add(regionsGroup);
    const regionMeshes: Array<{ mesh: THREE.Mesh; cage: THREE.Mesh; baseEmissive: number; phase: number; basePos: THREE.Vector3 }> = [];

    REGION_SPECS.forEach((reg, idx) => {
      const mat = new THREE.MeshPhysicalMaterial({
        color: reg.color,
        emissive: new THREE.Color(reg.color),
        emissiveIntensity: 0.68,
        roughness: 0.2,
        metalness: 0.16,
        clearcoat: 0.92,
        transparent: true,
        opacity: 0.7,
      });
      const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(reg.size * 0.86, 3), mat);
      mesh.position.set(...reg.pos);
      mesh.layers.enable(1);
      mesh.userData.inspectable = {
        id: reg.id,
        level: 2,
        title: reg.title,
        subtitle: 'Уровень 2 · Области мозга',
        description: reg.desc,
      } satisfies BrainInspectable;
      clickableMeshes.push(mesh);
      regionsGroup.add(mesh);

      const cage = new THREE.Mesh(
        new THREE.IcosahedronGeometry(reg.size * 1.06, 1),
        new THREE.MeshBasicMaterial({ color: reg.color, wireframe: true, transparent: true, opacity: 0.32 })
      );
      cage.position.set(...reg.pos);
      regionsGroup.add(cage);

      regionMeshes.push({
        mesh,
        cage,
        baseEmissive: 0.68,
        phase: idx * 0.95,
        basePos: new THREE.Vector3(...reg.pos),
      });
    });

    // Inter-region curved data arcs & traveling beads (Level 2)
    const regionArcLinks: Array<[number, number, string]> = [
      [0, 1, '#38BDF8'],
      [0, 2, '#818CF8'],
      [0, 3, '#22D3EE'],
      [1, 4, '#A78BFA'],
      [2, 4, '#F59E0B'],
      [3, 5, '#34D399'],
    ];
    const regionArcPulses: Array<{ curve: THREE.CatmullRomCurve3; bead: THREE.Mesh; speed: number; phase: number }> = [];
    const arcBeadGeo = new THREE.SphereGeometry(0.028, 10, 10);
    regionArcLinks.forEach(([aIdx, bIdx, hex], li) => {
      const aPos = new THREE.Vector3(...REGION_SPECS[aIdx].pos);
      const bPos = new THREE.Vector3(...REGION_SPECS[bIdx].pos);
      const mid = aPos.clone().lerp(bPos, 0.5).multiplyScalar(1.22);
      mid.y += 0.18;
      const curve = new THREE.CatmullRomCurve3([aPos, mid, bPos]);
      const arcMat = new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      regionsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.0085, 6, false), arcMat));
      const bead = new THREE.Mesh(arcBeadGeo, new THREE.MeshBasicMaterial({ color: hex }));
      regionsGroup.add(bead);
      regionArcPulses.push({ curve, bead, speed: 0.34 + li * 0.04, phase: li * 0.17 });
    });

    // --- LAYER 3: CRYSTALLINE NEURAL RELAY HUBS, FASCICULI & 40 IMPULSES ---
    const networkGroup = new THREE.Group();
    brainRoot.add(networkGroup);

    const networkNodes: THREE.Vector3[] = [];
    const nodeMeshes: Array<{ mesh: THREE.Group; basePos: THREE.Vector3; phase: number }> = [];
    const nodeMat = new THREE.MeshPhysicalMaterial({
      color: '#4F46E5',
      emissive: new THREE.Color('#7C3AED'),
      emissiveIntensity: 1.15,
      roughness: 0.18,
      clearcoat: 0.9,
    });
    const hubRingMat = new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: new THREE.Color('#0284C7'),
      emissiveIntensity: 0.75,
      metalness: 0.8,
      roughness: 0.2,
    });

    for (let i = 0; i < 48; i++) {
      const r = 0.24 + ((i * 37) % 100) / 115;
      const theta = i * 2.39996;
      const y = (i / 47 - 0.5) * 1.12 + 0.12;
      const pt = new THREE.Vector3(Math.cos(theta) * r * 0.84, y, Math.sin(theta) * r * 1.06);
      networkNodes.push(pt);

      const hubGroup = new THREE.Group();
      hubGroup.position.copy(pt);
      const crystalCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 1), nodeMat);
      crystalCore.layers.enable(1);
      crystalCore.userData.inspectable = {
        id: `net-hub-${i}`,
        level: 3,
        title: `Нейронный хаб #${i + 1}`,
        subtitle: 'Уровень 3 · Нейросеть',
        description: 'Узел маршрутизации кортикальных сигналов между функциональными зонами.',
      } satisfies BrainInspectable;
      clickableMeshes.push(crystalCore);
      hubGroup.add(crystalCore);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.005, 6, 18), hubRingMat);
      collar.rotation.x = Math.PI / 2 + (i % 3) * 0.4;
      hubGroup.add(collar);

      // Additive glow sprite halo on each relay hub
      const haloSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowSpriteTex,
          color: i % 2 === 0 ? '#38BDF8' : '#A78BFA',
          transparent: true,
          opacity: 0.52,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      haloSprite.scale.set(0.18, 0.18, 1);
      hubGroup.add(haloSprite);

      nodeMeshes.push({ mesh: hubGroup, basePos: pt.clone(), phase: i * 0.45 });
      networkGroup.add(hubGroup);
    }

    const linePoints: THREE.Vector3[] = [];
    const pulseTracts: Array<{ curve: THREE.CatmullRomCurve3; orb: THREE.Mesh; speed: number; phase: number }> = [];
    const orbGeo = new THREE.SphereGeometry(0.022, 10, 10);
    const orbMat = new THREE.MeshBasicMaterial({ color: '#38BDF8' });
    const curvedTractMat = new THREE.MeshStandardMaterial({
      color: '#3B82F6',
      emissive: new THREE.Color('#2563EB'),
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.46,
    });

    for (let i = 0; i < networkNodes.length; i++) {
      for (let j = i + 1; j < networkNodes.length; j++) {
        const d = networkNodes[i].distanceTo(networkNodes[j]);
        if (d < 0.64) {
          linePoints.push(networkNodes[i], networkNodes[j]);
          if (pulseTracts.length < 64 && (i + j) % 2 === 0) {
            const mid = networkNodes[i].clone().lerp(networkNodes[j], 0.5);
            mid.y += 0.065;
            const curve = new THREE.CatmullRomCurve3([networkNodes[i], mid, networkNodes[j]]);
            if (pulseTracts.length < 20) {
              networkGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.005, 6, false), curvedTractMat));
            }
            const orb = new THREE.Mesh(orbGeo, orbMat);
            networkGroup.add(orb);
            pulseTracts.push({
              curve,
              orb,
              speed: 0.36 + ((i * 7) % 10) * 0.05,
              phase: Math.random(),
            });
          }
        }
      }
    }
    const tractsGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
    const tractsMat = new THREE.LineBasicMaterial({
      color: '#2563EB',
      transparent: true,
      opacity: 0.45,
    });
    networkGroup.add(new THREE.LineSegments(tractsGeo, tractsMat));

    // --- LAYER 4: SCULPTED PYRAMIDAL NEURONS, DENDRITIC SPINES & NODES OF RANVIER ---
    const neuronsGroup = new THREE.Group();
    neuronsGroup.position.set(0.22, 0.25, 0.15);
    brainRoot.add(neuronsGroup);

    const somaGeo = createPyramidalSomaGeometry();
    const somaMat = new THREE.MeshPhysicalMaterial({
      color: '#2563EB',
      emissive: new THREE.Color('#3B82F6'),
      emissiveIntensity: 0.85,
      roughness: 0.16,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    });
    const nucleusMat = new THREE.MeshBasicMaterial({ color: '#BAE6FD' });
    const nucleolusMat = new THREE.MeshBasicMaterial({ color: '#F59E0B' });
    const dendriteMat = new THREE.MeshStandardMaterial({
      color: '#4F46E5',
      emissive: new THREE.Color('#4338CA'),
      emissiveIntensity: 0.45,
      roughness: 0.28,
    });
    const spineMat = new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: new THREE.Color('#0284C7'),
      emissiveIntensity: 0.65,
    });
    const myelinMat = new THREE.MeshPhysicalMaterial({
      color: '#E0E7FF',
      roughness: 0.2,
      clearcoat: 0.92,
      metalness: 0.1,
    });
    const ranvierMat = new THREE.MeshBasicMaterial({ color: '#F59E0B' });
    const saltatoryFlashes: Array<{ mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; phase: number }> = [];
    const flashGeo = new THREE.SphereGeometry(0.016, 10, 10);
    const flashMat = new THREE.MeshBasicMaterial({
      color: '#FDE047',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const neuronOffsets = [
      [0, 0, 0],
      [0.24, 0.12, 0.14],
      [-0.22, -0.08, 0.16],
      [0.14, -0.18, -0.18],
      [-0.18, 0.18, -0.12],
      [0.34, -0.05, -0.06],
    ];
    neuronOffsets.forEach((off, nIdx) => {
      const nGroup = new THREE.Group();
      nGroup.position.set(off[0], off[1], off[2]);

      const soma = new THREE.Mesh(somaGeo, somaMat);
      soma.layers.enable(1);
      soma.userData.inspectable = {
        id: `neuron-${nIdx}`,
        level: 4,
        title: `Пирамидальный нейрон N-${101 + nIdx}`,
        subtitle: 'Уровень 4 · Нейроны',
        description:
          'Пирамидальная сома с ядрышком, ветвящимися дендритами, синаптическими шипиками и перехватами Ранвье.',
      } satisfies BrainInspectable;
      clickableMeshes.push(soma);
      nGroup.add(soma);

      const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), nucleusMat);
      nucleus.position.y = -0.01;
      nGroup.add(nucleus);
      const nucleolus = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), nucleolusMat);
      nucleolus.position.set(0.005, -0.008, 0.005);
      nGroup.add(nucleolus);

      for (let d = 0; d < 6; d++) {
        const ang = (d / 6) * Math.PI * 2 + nIdx;
        const p1 = new THREE.Vector3(Math.cos(ang) * 0.1, (d % 2 === 0 ? 1 : -1) * 0.05, Math.sin(ang) * 0.1);
        const p2 = new THREE.Vector3(Math.cos(ang) * 0.22, (d % 2 === 0 ? 1 : -1) * 0.1, Math.sin(ang) * 0.22);
        const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), p1, p2]);
        nGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.007, 6, false), dendriteMat));

        // Bifurcated secondary dendrite branch + dendritic spines
        if (d > 0) {
          const branchEnd = p1.clone().add(new THREE.Vector3(Math.cos(ang + 0.65) * 0.11, 0.055, Math.sin(ang + 0.65) * 0.11));
          const bCurve = new THREE.CatmullRomCurve3([p1, branchEnd]);
          nGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bCurve, 8, 0.0042, 5, false), dendriteMat));
          [0.45, 0.78].forEach((t) => {
            const sp = curve.getPointAt(t);
            const spine = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 6, 6), spineMat);
            spine.position.set(sp.x, sp.y + 0.011, sp.z);
            nGroup.add(spine);
          });
        } else {
          // Segmented myelin sheaths + glowing Nodes of Ranvier + saltatory flash wave
          const segTs = [0.24, 0.5, 0.76];
          segTs.forEach((t, sIdx) => {
            const mp = curve.getPointAt(t);
            const mSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.026, 4, 8), myelinMat);
            mSeg.position.copy(mp);
            mSeg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().normalize());
            nGroup.add(mSeg);
            if (sIdx < segTs.length - 1) {
              const np = curve.getPointAt(t + 0.13);
              const ranvier = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), ranvierMat);
              ranvier.position.copy(np);
              nGroup.add(ranvier);
            }
          });
          const flash = new THREE.Mesh(flashGeo, flashMat);
          nGroup.add(flash);
          saltatoryFlashes.push({ mesh: flash, curve, phase: nIdx * 0.18 });
        }
      }
      neuronsGroup.add(nGroup);
    });

    // --- LAYER 5: MACROMOLECULAR SYNAPTIC CLEFT, MITOCHONDRIA & PENTAMERIC ION CHANNELS ---
    const synapseGroup = new THREE.Group();
    synapseGroup.position.set(0.36, 0.28, 0.24);
    brainRoot.add(synapseGroup);

    const preBoutonMat = new THREE.MeshPhysicalMaterial({
      color: '#0284C7',
      emissive: new THREE.Color('#0369A1'),
      emissiveIntensity: 0.65,
      roughness: 0.18,
      clearcoat: 0.95,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    const postReceptorMat = new THREE.MeshPhysicalMaterial({
      color: '#7C3AED',
      emissive: new THREE.Color('#6D28D9'),
      emissiveIntensity: 0.68,
      roughness: 0.18,
      clearcoat: 0.95,
      transparent: true,
      opacity: 0.78,
    });

    const preProfile = [
      new THREE.Vector2(0.025, -0.12),
      new THREE.Vector2(0.048, -0.05),
      new THREE.Vector2(0.118, 0.04),
      new THREE.Vector2(0.104, 0.092),
      new THREE.Vector2(0.0, 0.088),
    ];
    const preBouton = new THREE.Mesh(new THREE.LatheGeometry(preProfile, 28), preBoutonMat);
    preBouton.rotation.z = -Math.PI / 2;
    preBouton.position.set(-0.14, 0, 0);
    preBouton.layers.enable(1);
    preBouton.userData.inspectable = {
      id: 'synapse-pre',
      level: 5,
      title: 'Пресинаптическая терминаль',
      subtitle: 'Уровень 5 · Синапсы',
      description: 'Активная зона с митохондрией АТФ-питания и пулом докированных везикул нейромедиатора.',
    } satisfies BrainInspectable;
    clickableMeshes.push(preBouton);
    synapseGroup.add(preBouton);

    // Internal Mitochondrion inside presynaptic terminal + ATP Cristae Ridges
    const mitoMat = new THREE.MeshPhysicalMaterial({
      color: '#F97316',
      emissive: new THREE.Color('#EA580C'),
      emissiveIntensity: 0.75,
      roughness: 0.22,
      clearcoat: 0.85,
    });
    const mitoGroup = new THREE.Group();
    mitoGroup.rotation.z = Math.PI / 2 - 0.25;
    mitoGroup.position.set(-0.13, 0.032, 0.015);
    mitoGroup.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.055, 6, 12), mitoMat));
    const cristaeMat = new THREE.MeshBasicMaterial({ color: '#FEF08A' });
    [-0.018, 0, 0.018].forEach((cy) => {
      const crista = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0032, 6, 14), cristaeMat);
      crista.rotation.x = Math.PI / 2;
      crista.position.y = cy;
      mitoGroup.add(crista);
    });
    synapseGroup.add(mitoGroup);

    // Docked internal vesicle reserve pool
    const reserveMat = new THREE.MeshBasicMaterial({ color: '#FBBF24' });
    for (let r = 0; r < 6; r++) {
      const rv = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), reserveMat);
      rv.position.set(-0.085 - (r % 2) * 0.025, ((r % 3) - 1) * 0.032, (Math.floor(r / 3) - 0.5) * 0.04);
      synapseGroup.add(rv);
    }

    const postProfile = [
      new THREE.Vector2(0.03, -0.12),
      new THREE.Vector2(0.05, -0.04),
      new THREE.Vector2(0.124, 0.05),
      new THREE.Vector2(0.095, 0.075),
      new THREE.Vector2(0.0, 0.055),
    ];
    const postBouton = new THREE.Mesh(new THREE.LatheGeometry(postProfile, 28), postReceptorMat);
    postBouton.rotation.z = Math.PI / 2;
    postBouton.position.set(0.14, 0, 0);
    postBouton.layers.enable(1);
    postBouton.userData.inspectable = {
      id: 'synapse-post',
      level: 5,
      title: 'Постсинаптический рецепторный узел',
      subtitle: 'Уровень 5 · Синапсы',
      description: 'Мембрана с PSD-95 плотностью и 6 пентамерными ионными каналами для приёма медиатора.',
    } satisfies BrainInspectable;
    clickableMeshes.push(postBouton);
    synapseGroup.add(postBouton);

    // 6 Pentameric Ion-Channel Receptor Complexes on postsynaptic face
    const channelMat = new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#0EA5E9', emissiveIntensity: 0.95 });
    for (let c = 0; c < 6; c++) {
      const ca = (c / 6) * Math.PI * 2;
      const receptorGroup = new THREE.Group();
      receptorGroup.position.set(0.068, Math.cos(ca) * 0.052, Math.sin(ca) * 0.052);
      for (let sub = 0; sub < 5; sub++) {
        const sa = (sub / 5) * Math.PI * 2;
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.026, 8), channelMat);
        barrel.rotation.z = Math.PI / 2;
        barrel.position.set(0, Math.cos(sa) * 0.009, Math.sin(sa) * 0.009);
        receptorGroup.add(barrel);
      }
      synapseGroup.add(receptorGroup);
    }

    // Lipid bilayer membrane rings framing the synaptic cleft + Ca2+ influx ions
    const bilayerMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    [-0.078, 0.088].forEach((bx) => {
      const bRing = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.0045, 8, 36), bilayerMat);
      bRing.rotation.y = Math.PI / 2;
      bRing.position.x = bx;
      synapseGroup.add(bRing);
    });

    const caIons: Array<{ mesh: THREE.Mesh; angle: number; phase: number }> = [];
    const caMat = new THREE.MeshBasicMaterial({ color: '#34D399' });
    const caGeo = new THREE.SphereGeometry(0.007, 6, 6);
    for (let k = 0; k < 10; k++) {
      const cm = new THREE.Mesh(caGeo, caMat);
      synapseGroup.add(cm);
      caIons.push({ mesh: cm, angle: (k / 10) * Math.PI * 2, phase: k / 10 });
    }

    const vesicles: Array<{ mesh: THREE.Mesh; offsetZ: number; offsetY: number; phase: number }> = [];
    const vesMat = new THREE.MeshBasicMaterial({ color: '#F59E0B' });
    for (let v = 0; v < 24; v++) {
      const vm = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 8, 8), vesMat);
      synapseGroup.add(vm);
      vesicles.push({
        mesh: vm,
        offsetY: ((v % 6) - 2.5) * 0.021,
        offsetZ: ((Math.floor(v / 6) % 4) - 1.5) * 0.021,
        phase: v / 24,
      });
    }

    // Raycasting on click
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0 && hits[0].object.userData?.inspectable) {
        setSelectedNode(hits[0].object.userData.inspectable as BrainInspectable);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    const tmpVec = new THREE.Vector3();
    const desiredCamPos = new THREE.Vector3();
    const targetWaveCol = new THREE.Color();
    let timerId = 0;
    let timerIsTimeout = false;
    let disposed = false;

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const onContextLost = (ev: Event) => ev.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let appliedTheme: 'dark' | 'light' = 'dark';

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const s = stateRef.current;

      if (s.studioTheme !== appliedTheme) {
        appliedTheme = s.studioTheme;
        const isDark = appliedTheme === 'dark';
        const targetBg = isDark ? bgDark : bgLight;
        (scene.background as THREE.Color).copy(targetBg);
        (scene.fog as THREE.FogExp2).color.copy(targetBg);
        (scene.fog as THREE.FogExp2).density = isDark ? 0.036 : 0.024;
        hemi.color.set(isDark ? '#BFDBFE' : '#FFFFFF');
        hemi.groundColor.set(isDark ? '#0B1120' : '#CBD5E1');
        hemi.intensity = isDark ? 0.85 : 1.25;
        rim.intensity = isDark ? 2.45 : 1.2;
        coreLight.intensity = isDark ? 2.6 : 0.45;
        deckMeshMat.map = isDark ? deckDarkTex : deckLightTex;
        deckMeshMat.needsUpdate = true;
        bezelRingMat.color.set(isDark ? '#38BDF8' : '#2563EB');
        bezelRingMat.emissiveIntensity = isDark ? 1.25 : 0.2;
        optScanRing.visible = isDark;
        if (softboxes.length === 3) {
          softboxes[0].intensity = isDark ? 4.2 : 2.1;
          softboxes[1].intensity = isDark ? 3.2 : 1.7;
          softboxes[2].intensity = isDark ? 5.6 : 2.4;
        }
      }

      const liveMultiplier = s.isLiveAiComputing ? 2.25 : 1.0;
      optScanRing.position.y = 0.85 + Math.sin(elapsed * 0.9) * 0.52;
      optScanRingMat.opacity = 0.16 + 0.12 * Math.abs(Math.cos(elapsed * 0.9));

      brainOscUniforms.uOscTime.value = elapsed;
      brainOscUniforms.uOscAmp.value = THREE.MathUtils.damp(
        brainOscUniforms.uOscAmp.value,
        s.isLiveAiComputing ? 0.088 : 0.048,
        6,
        delta
      );
      brainOscUniforms.uOscFreq.value = THREE.MathUtils.damp(
        brainOscUniforms.uOscFreq.value,
        s.isLiveAiComputing ? 1.55 : 1.0,
        5,
        delta
      );
      targetWaveCol.set(s.isLiveAiComputing ? '#F59E0B' : '#38BDF8');
      brainOscUniforms.uWaveColor.value.lerp(targetWaveCol, 1 - Math.exp(-6 * delta));

      const breathWave = Math.sin(elapsed * 2.1 * liveMultiplier);
      brainRoot.position.y = Math.sin(elapsed * 1.4 * liveMultiplier) * 0.032;
      brainRoot.rotation.x = Math.sin(elapsed * 1.35 * liveMultiplier) * 0.038;
      brainRoot.rotation.z = Math.cos(elapsed * 1.65 * liveMultiplier) * 0.036;
      brainRoot.rotation.y += delta * (s.level <= 2 ? 0.11 : 0.02);
      const elasticScale = 1 + breathWave * (s.isLiveAiComputing ? 0.036 : 0.018);
      brainRoot.scale.set(
        elasticScale,
        1 - breathWave * (s.isLiveAiComputing ? 0.02 : 0.01),
        elasticScale
      );

      for (const hp of hemispherePivots) {
        const hemiPulse = Math.sin(elapsed * 2.7 * liveMultiplier + (hp.side < 0 ? 0 : 0.9));
        hp.group.position.x = hp.side * (0.42 + hemiPulse * (s.isLiveAiComputing ? 0.024 : 0.012));
        hp.group.rotation.z = hp.side * hemiPulse * 0.022;
      }

      for (const gr of gimbalRings) {
        gr.mesh.rotation.x = gr.baseTiltX + Math.sin(elapsed * 1.2 + gr.speed) * 0.05;
        gr.mesh.rotation.z = gr.baseTiltZ + Math.cos(elapsed * 1.1) * 0.04;
        gr.mesh.rotation.y += delta * gr.speed * liveMultiplier;
      }

      particleMat.color.set(s.isLiveAiComputing ? '#D97706' : '#1D4ED8');
      orbMat.color.set(s.isLiveAiComputing ? '#D97706' : '#0284C7');
      gimbalMat.color.set(s.isLiveAiComputing ? '#F59E0B' : '#3B82F6');
      lobeMat.emissive.set(s.isLiveAiComputing ? '#D97706' : '#1D4ED8');
      lobeMat.emissiveIntensity = (s.isLiveAiComputing ? 0.32 : 0.16) + breathWave * 0.05;

      const pAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        const ph = particlePhase[i];
        const bx = particleBasePos[i * 3];
        const by = particleBasePos[i * 3 + 1];
        const bz = particleBasePos[i * 3 + 2];
        pAttr.setXYZ(
          i,
          bx + Math.cos(elapsed * 1.2 + ph) * 0.03,
          by + Math.sin(elapsed * 1.9 * liveMultiplier + ph) * 0.042,
          bz + Math.sin(elapsed * 1.3 + ph) * 0.03
        );
      }
      pAttr.needsUpdate = true;

      regionMeshes.forEach((rm) => {
        const mat = rm.mesh.material as THREE.MeshPhysicalMaterial;
        const pulse = Math.sin(elapsed * 2.4 * liveMultiplier + rm.phase);
        mat.emissiveIntensity =
          (rm.baseEmissive + pulse * 0.28) * (s.isLiveAiComputing ? 1.45 : 1.0);
        const sc = 1 + pulse * (s.isLiveAiComputing ? 0.085 : 0.045);
        rm.mesh.scale.setScalar(sc);
        rm.cage.scale.setScalar(sc * 1.02);
        rm.cage.rotation.y += delta * 0.35;
        const ny = rm.basePos.y + Math.sin(elapsed * 2.0 * liveMultiplier + rm.phase) * 0.016;
        rm.mesh.position.y = ny;
        rm.cage.position.y = ny;
      });

      for (const nm of nodeMeshes) {
        const osc = Math.sin(elapsed * 2.7 * liveMultiplier + nm.phase) * 0.016;
        nm.mesh.position.set(nm.basePos.x, nm.basePos.y + osc, nm.basePos.z);
        nm.mesh.rotation.y += delta * 0.8;
      }

      for (const ap of regionArcPulses) {
        const t = (elapsed * ap.speed * liveMultiplier + ap.phase) % 1;
        ap.curve.getPointAt(t, tmpVec);
        ap.bead.position.copy(tmpVec);
      }

      for (const sf of saltatoryFlashes) {
        const t = (elapsed * 0.85 * liveMultiplier + sf.phase) % 1;
        sf.curve.getPointAt(t, tmpVec);
        sf.mesh.position.copy(tmpVec);
        sf.mesh.scale.setScalar(0.65 + Math.sin(t * Math.PI) * 0.85);
      }

      for (const tract of pulseTracts) {
        const t = (elapsed * tract.speed * liveMultiplier + tract.phase) % 1;
        tract.curve.getPointAt(t, tmpVec);
        tract.orb.position.copy(tmpVec);
      }

      for (const ci of caIons) {
        const prog = (elapsed * 0.72 * liveMultiplier + ci.phase) % 1;
        const radius = THREE.MathUtils.lerp(0.145, 0.045, prog);
        ci.mesh.position.set(
          -0.11 + prog * 0.03,
          Math.cos(ci.angle) * radius,
          Math.sin(ci.angle) * radius
        );
      }
      channelMat.emissiveIntensity = 0.8 + Math.sin(elapsed * 4.5 * liveMultiplier) * 0.4;

      for (const ves of vesicles) {
        const progress = (elapsed * 0.55 * liveMultiplier + ves.phase) % 1;
        ves.mesh.position.set(
          THREE.MathUtils.lerp(-0.07, 0.07, progress),
          ves.offsetY + Math.sin(progress * Math.PI * 2) * 0.008,
          ves.offsetZ
        );
      }

      const camDist = camera.position.distanceTo(controls.target);
      if (s.autoLodOnZoom && !s.cameraFlying) {
        const detected: ShivaBrainLevel =
          camDist < 1.1
            ? 5
            : camDist < 2.05
            ? 4
            : camDist < 3.35
            ? 3
            : camDist < 4.5
            ? 2
            : 1;
        if (detected !== s.level) {
          s.level = detected;
          setLevel(detected);
        }
      }

      fullBrainGroup.visible = s.level <= 3;
      const targetOpacity = s.level === 1 ? 0.74 : s.level === 2 ? 0.24 : 0.1;
      lobeMat.opacity = THREE.MathUtils.damp(lobeMat.opacity, targetOpacity, 6, delta);
      lobeMat.depthWrite = lobeMat.opacity > 0.45;
      regionsGroup.visible = s.level >= 2 && s.level <= 3;
      networkGroup.visible = s.level >= 2 && s.level <= 4;
      neuronsGroup.visible = s.level >= 3;
      synapseGroup.visible = s.level >= 4;

      if (s.cameraFlying) {
        controls.target.x = THREE.MathUtils.damp(controls.target.x, s.targetLook.x, 5.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, s.targetLook.y, 5.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, s.targetLook.z, 5.5, delta);

        const dir = tmpVec.copy(camera.position).sub(controls.target);
        if (dir.lengthSq() < 0.001) dir.set(0.5, 0.3, 1);
        dir.normalize().multiplyScalar(s.targetCamDistance);
        desiredCamPos.copy(controls.target).add(dir);

        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, 5.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, 5.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, 5.5, delta);

        if (camera.position.distanceTo(desiredCamPos) < 0.04) {
          s.cameraFlying = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      scheduleNextLoopFrame(renderer, isSoftwareGl, tick, (id, isT) => {
        timerId = id;
        timerIsTimeout = isT;
      });
    };

    tick();

    return () => {
      disposed = true;
      if (timerIsTimeout) window.clearTimeout(timerId);
      else cancelAnimationFrame(timerId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      disposeObjectTree(scene);
      cleanupEnv();
      renderer.dispose();
    };
  }, []);

  const localizedNode = selectedNode ? getLocalizedBrainInspectable(selectedNode, lang) : null;

  return (
    <div className="relative w-full h-[640px] lg:h-[720px] rounded-2xl overflow-hidden border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] shadow-xs">
      <div ref={mountRef} className="w-full h-full" />

      {webGlUnavailable && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#F8FAFC] dark:bg-[#0B0C0E] text-[#0F172A] dark:text-[#F4F1EA]">
          <RotateCcw className="w-10 h-10 text-[#1D4ED8] mb-2" />
          <p className="font-serif text-base font-semibold">
            {tr('3D-мозг Арчи (WebGL недоступен)', 'Арчигийн 3D тархи (WebGL боломжгүй)', 'ARCHI 3D Brain (WebGL Unavailable)')}
          </p>
          <p className="text-xs text-[#64748B] dark:text-[#848077] mt-1 max-w-md">
            {tr(
              'Монитор ARCHIE MIND и граф памяти доступны в соседней вкладке.',
              'ARCHIE MIND монитор болон санах ойн зураглал зэргэлдээ таб дээр боломжтой.',
              'ARCHIE MIND monitor and memory graph remain available in adjacent tabs.'
            )}
          </p>
        </div>
      )}

      {/* Minimal Top Bar */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3">
        <div className="pointer-events-auto px-4 py-2 rounded-xl bg-white/95 dark:bg-[#121418]/95 border border-[#E2E8F0] dark:border-[#262A33] shadow-sm text-xs text-slate-600 dark:text-[#B8B3A8] flex items-center gap-2.5">
          <span className="font-semibold text-slate-900 dark:text-[#F4F1EA] whitespace-nowrap">{modeTitle}</span>
          <span aria-hidden="true" className="text-slate-300 dark:text-[#444A54]">·</span>
          <span className="text-blue-700 dark:text-blue-400 font-medium whitespace-nowrap">
            {SHIVA_BRAIN_LEVEL_META[level].code[lang]}
          </span>
          {isLiveAiComputing && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-[#444A54]">·</span>
              <span className="text-amber-700 dark:text-amber-400 font-medium whitespace-nowrap">
                {tr('Пик вычислений', 'Тооцооллын оргил', 'Peak Compute')}
              </span>
            </>
          )}
        </div>

        <button
          onClick={() => jumpToLevel(1)}
          className="pointer-events-auto px-3.5 py-2 rounded-xl bg-white/95 dark:bg-[#121418]/95 border border-[#E2E8F0] dark:border-[#262A33] shadow-sm hover:border-slate-300 dark:hover:border-[#3A404D] text-xs font-medium text-slate-700 dark:text-[#D5D0C5] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5 text-slate-500 dark:text-[#848077]" />
          <span>{tr('Общий план', 'Ерөнхий харагдац', 'Overview')}</span>
        </button>
      </div>

      {/* Compact Inspected Node Card */}
      {localizedNode && (
        <div className="absolute top-16 right-4 w-[min(328px,88vw)] px-4 py-3.5 rounded-2xl bg-white/95 dark:bg-[#121418]/95 border border-[#E2E8F0] dark:border-[#262A33] shadow-md text-xs text-slate-700 dark:text-[#B8B3A8] space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-semibold text-slate-900 dark:text-[#F4F1EA]">{localizedNode.title}</div>
              <div className="text-[11px] text-blue-700 dark:text-blue-400 font-medium mt-0.5">{localizedNode.subtitle}</div>
            </div>
            <button
              onClick={() => setSelectedNode(null)}
              className="text-[11px] text-slate-500 dark:text-[#848077] hover:text-slate-900 dark:hover:text-[#F4F1EA] cursor-pointer"
            >
              {tr('Закрыть', 'Хаах', 'Close')}
            </button>
          </div>
          <p className="text-slate-600 dark:text-[#B8B3A8] leading-relaxed pt-1 border-t border-slate-100 dark:border-[#262A33]">{localizedNode.description}</p>
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 transition-transform duration-200 w-[min(900px,94vw)] ${
          dockCollapsed ? 'bottom-3 translate-y-[calc(100%-30px)]' : 'bottom-4 translate-y-0'
        }`}
      >
        <div className="flex justify-center mb-1">
          <button
            onClick={() => setDockCollapsed((p) => !p)}
            className="px-3.5 py-1 rounded-t-xl bg-white/95 dark:bg-[#121418]/95 border border-b-0 border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-slate-600 dark:text-[#B8B3A8] hover:text-slate-900 dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer shadow-xs"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? tr('Уровни мозга', 'Тархины түвшнүүд', 'Brain Levels') : tr('Свернуть панель', 'Самбар хураах', 'Collapse')}</span>
          </button>
        </div>

        <div className="rounded-2xl bg-white/95 dark:bg-[#121418]/95 border border-[#E2E8F0] dark:border-[#262A33] shadow-md p-3.5 space-y-2.5 text-xs text-slate-700 dark:text-[#B8B3A8]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33]">
              {([1, 2, 3, 4, 5] as ShivaBrainLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => jumpToLevel(lvl)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    level === lvl
                      ? 'bg-white dark:bg-[#1A1D23] text-slate-900 dark:text-[#F4F1EA] shadow-xs'
                      : 'text-slate-600 dark:text-[#848077] hover:text-slate-900 dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {lvl}. {SHIVA_BRAIN_LEVEL_META[lvl].label[lang]}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33]">
                {(['dark', 'light'] as const).map((th) => (
                  <button
                    key={th}
                    onClick={() => setStudioTheme(th)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-medium cursor-pointer transition-colors ${
                      studioTheme === th
                        ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
                        : 'text-slate-600 dark:text-[#848077]'
                    }`}
                  >
                    {th === 'dark' ? tr('Неон', 'Неон', 'Neon') : tr('Студия', 'Студи', 'Studio')}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setAutoLodOnZoom((p) => !p)}
                className={`px-3 py-1.5 rounded-lg border text-xs whitespace-nowrap cursor-pointer transition-colors ${
                  autoLodOnZoom
                    ? 'border-blue-200 dark:border-blue-500/40 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 font-medium'
                    : 'border-slate-200 dark:border-[#262A33] text-slate-600 dark:text-[#B8B3A8] bg-white dark:bg-[#0B0C0E]'
                }`}
              >
                {tr('Авто-масштаб', 'Авто-томруулалт', 'Auto-LOD')}:{' '}
                {autoLodOnZoom ? tr('Вкл', 'Асаалттай', 'On') : tr('Выкл', 'Унтраалттай', 'Off')}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] text-[11px] text-slate-500 dark:text-[#848077]">
            <span className="text-slate-600 dark:text-[#B8B3A8]">{SHIVA_BRAIN_LEVEL_META[level].hint[lang]}</span>
            {lastExecutionLabel && (
              <span className="font-mono tabular-nums text-slate-600 dark:text-[#B8B3A8]">{lastExecutionLabel}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
