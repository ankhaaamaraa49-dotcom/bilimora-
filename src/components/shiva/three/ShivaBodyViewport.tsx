import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ChevronDown, ChevronUp, RotateCcw, Eye } from 'lucide-react';
import type {
  ShivaAgentId,
  ShivaBodySystemId,
  ShivaBodyViewMode,
} from '../../../types/shiva.ts';
import {
  createArmorPanelTexture,
  createBrushedMetalTexture,
  createCircuitPanelTexture,
  createCorticalBumpTexture,
  createLabDeckTexture,
  createRadialShadowTexture,
  createShivaStudioRenderer,
  disposeObjectTree,
  scheduleNextLoopFrame,
} from './shiva3dShared.ts';

export interface BodyPartSpec {
  id: string;
  label: string;
  system: ShivaBodySystemId | 'shell';
  systemLabel: string;
  description: string;
  telemetryNote: string;
}

const SYSTEM_META: Record<
  ShivaBodySystemId,
  { label: string; color: string; shortDesc: string }
> = {
  skeleton: {
    label: 'Каркас',
    color: '#94A3B8',
    shortDesc: 'Титановый позвоночник, рёберный каркас, амортизаторы и шарниры.',
  },
  neural: {
    label: 'Нейрошина',
    color: '#7C3AED',
    shortDesc: 'Краниальный мозг, спинной ствол и оптоволоконная периферия.',
  },
  energy: {
    label: 'Питание',
    color: '#D97706',
    shortDesc: 'Многокольцевой реакторный модуль и силовые шины 48В.',
  },
  circulation: {
    label: 'Циркуляция',
    color: '#0891B2',
    shortDesc: 'Двухконтурный насос и магистраль диэлектрического хладагента.',
  },
  sensor: {
    label: 'Сенсоры',
    color: '#0284C7',
    shortDesc: 'Бинокулярная оптика с ирис-оправами, LiDAR и акустические массивы.',
  },
  computing: {
    label: 'Вычислитель',
    color: '#4F46E5',
    shortDesc: 'Тензорные лезвия с медными теплоотводами и оптическим интерфейсом.',
  },
  cooling: {
    label: 'Охлаждение',
    color: '#06B6D4',
    shortDesc: 'Ребристый теплообменник, теплотрубки и двойные турбовентиляторы.',
  },
};

interface ShivaBodyViewportProps {
  agentId: ShivaAgentId;
  onSelectAgent?: (id: ShivaAgentId) => void;
  defaultExplodedPercent?: number;
  defaultViewMode?: ShivaBodyViewMode;
  modeTitle: string;
}

interface ExplodableNode {
  object: THREE.Object3D;
  basePos: THREE.Vector3;
  explodeVec: THREE.Vector3;
  layerKey: ShivaBodySystemId | 'shell';
}

function createBeveledChestGeometry(side: -1 | 1): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  if (side < 0) {
    shape.moveTo(0.015, -0.22);
    shape.lineTo(0.145, -0.16);
    shape.lineTo(0.185, 0.08);
    shape.lineTo(0.095, 0.23);
    shape.lineTo(-0.085, 0.2);
    shape.lineTo(-0.115, -0.02);
    shape.closePath();
  } else {
    shape.moveTo(-0.015, -0.22);
    shape.lineTo(0.115, -0.02);
    shape.lineTo(0.085, 0.2);
    shape.lineTo(-0.095, 0.23);
    shape.lineTo(-0.185, 0.08);
    shape.lineTo(-0.145, -0.16);
    shape.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 2,
    depth: 0.088,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.024,
    bevelSegments: 4,
  });
  geo.center();
  return geo;
}

function createPatellaShieldGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.075);
  shape.lineTo(0.062, 0.028);
  shape.lineTo(0.044, -0.065);
  shape.lineTo(0, -0.082);
  shape.lineTo(-0.044, -0.065);
  shape.lineTo(-0.062, 0.028);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function createScapulaGeometry(side: -1 | 1): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.14);
  shape.lineTo(side * 0.14, 0.11);
  shape.lineTo(side * 0.11, -0.14);
  shape.lineTo(side * 0.02, -0.16);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function createComputeBladeGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.072, -0.18);
  shape.lineTo(0.072, -0.18);
  shape.lineTo(0.082, 0.12);
  shape.lineTo(0.048, 0.19);
  shape.lineTo(-0.048, 0.19);
  shape.lineTo(-0.082, 0.12);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function createSculptedPalmGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.034, -0.052);
  shape.lineTo(0.034, -0.052);
  shape.lineTo(0.046, 0.032);
  shape.lineTo(0.029, 0.055);
  shape.lineTo(-0.029, 0.055);
  shape.lineTo(-0.046, 0.032);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.009,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function createToePlateGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.032, -0.05);
  shape.lineTo(0.032, -0.05);
  shape.lineTo(0.038, 0.045);
  shape.lineTo(0.02, 0.07);
  shape.lineTo(-0.02, 0.07);
  shape.lineTo(-0.038, 0.045);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.center();
  return geo;
}

export const ShivaBodyViewport: React.FC<ShivaBodyViewportProps> = ({
  agentId,
  defaultExplodedPercent = 0,
  defaultViewMode = 'solid',
  modeTitle,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [viewMode, setViewMode] = useState<ShivaBodyViewMode>(defaultViewMode);
  const [explodePercent, setExplodePercent] = useState<number>(defaultExplodedPercent);
  const [visibleSystems, setVisibleSystems] = useState<Record<ShivaBodySystemId, boolean>>({
    skeleton: true,
    neural: true,
    energy: true,
    circulation: true,
    sensor: true,
    computing: true,
    cooling: true,
  });
  const [showShell, setShowShell] = useState<boolean>(true);
  const [selectedPart, setSelectedPart] = useState<BodyPartSpec | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [cameraPreset, setCameraPreset] = useState<'front' | 'profile' | 'top' | 'core'>('front');
  const [webGlUnavailable, setWebGlUnavailable] = useState(false);

  const stateRef = useRef({
    agentId,
    viewMode,
    explodeRatio: explodePercent / 100,
    visibleSystems,
    showShell,
    cameraPreset,
    cameraAnimating: false,
  });

  useEffect(() => {
    setExplodePercent(defaultExplodedPercent);
  }, [defaultExplodedPercent]);

  useEffect(() => {
    setViewMode(defaultViewMode);
  }, [defaultViewMode]);

  useEffect(() => {
    stateRef.current.agentId = agentId;
    stateRef.current.viewMode = viewMode;
    stateRef.current.explodeRatio = explodePercent / 100;
    stateRef.current.visibleSystems = visibleSystems;
    stateRef.current.showShell = showShell;
  }, [agentId, viewMode, explodePercent, visibleSystems, showShell]);

  const applyCameraPreset = (preset: 'front' | 'profile' | 'top' | 'core') => {
    setCameraPreset(preset);
    stateRef.current.cameraPreset = preset;
    stateRef.current.cameraAnimating = true;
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
    scene.background = new THREE.Color('#F8FAFC');
    scene.fog = new THREE.FogExp2('#F8FAFC', 0.026);
    if (envMap) scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(container.clientWidth, 320) / Math.max(container.clientHeight, 260),
      0.1,
      60
    );
    camera.position.set(1.85, 2.05, 4.35);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.5, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.15;
    controls.maxDistance = 9.2;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.update();

    controls.addEventListener('start', () => {
      stateRef.current.cameraAnimating = false;
    });

    // Studio Three-Point Lighting
    const hemi = new THREE.HemisphereLight('#FFFFFF', '#CBD5E1', 1.25);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFFBEB', 1.95);
    keyLight.position.set(4.5, 7.5, 5.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -3.2;
    keyLight.shadow.camera.right = 3.2;
    keyLight.shadow.camera.top = 4.2;
    keyLight.shadow.camera.bottom = -1;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#E0F2FE', 0.8);
    fillLight.position.set(-4, 2.5, 3);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#38BDF8', 1.2);
    rimLight.position.set(-4.2, 4.5, -4.5);
    scene.add(rimLight);

    // Calibrated Dual-Tier Architectural Studio Pedestal
    const deckTex = createLabDeckTexture(renderer, '#2563EB');
    const deckGroup = new THREE.Group();
    const deckUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.28, 0.08, 64),
      new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.34, metalness: 0.14 })
    );
    deckUpper.position.y = -0.04;
    deckUpper.receiveShadow = true;
    deckGroup.add(deckUpper);

    const deckBezel = new THREE.Mesh(
      new THREE.TorusGeometry(2.16, 0.018, 12, 72),
      new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.88, roughness: 0.22 })
    );
    deckBezel.rotation.x = Math.PI / 2;
    deckBezel.position.y = 0.002;
    deckGroup.add(deckBezel);

    const deckBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.38, 2.55, 0.1, 64),
      new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.45, metalness: 0.22 })
    );
    deckBase.position.y = -0.13;
    deckBase.receiveShadow = true;
    deckGroup.add(deckBase);

    // Precision perimeter alignment pins around pedestal
    const pinGeo = new THREE.CylinderGeometry(0.025, 0.032, 0.04, 12);
    const pinMat = new THREE.MeshStandardMaterial({ color: '#2563EB', metalness: 0.8, roughness: 0.2 });
    for (let p = 0; p < 12; p++) {
      const ang = (p / 12) * Math.PI * 2;
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.set(Math.cos(ang) * 2.02, 0.01, Math.sin(ang) * 2.02);
      deckGroup.add(pin);
    }
    scene.add(deckGroup);

    const shadowTex = createRadialShadowTexture();
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.4),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.62,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.008;
    scene.add(contactShadow);

    // Composite Humanoid Group
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const explodableNodes: ExplodableNode[] = [];
    const clickableObjects: THREE.Object3D[] = [];

    const registerPart = (
      obj: THREE.Object3D,
      spec: BodyPartSpec,
      explodeVec: THREE.Vector3
    ) => {
      obj.userData.partSpec = spec;
      obj.layers.enable(1);
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.partSpec = spec;
          child.layers.enable(1);
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      clickableObjects.push(obj);
      explodableNodes.push({
        object: obj,
        basePos: obj.position.clone(),
        explodeVec,
        layerKey: spec.system,
      });
      rootGroup.add(obj);
    };

    const brushedTex = createBrushedMetalTexture(renderer);
    const armorPanelTex = createArmorPanelTexture(renderer);
    const corticalBumpTex = createCorticalBumpTexture(renderer);

    // Luxury Ceramic Porcelain White (with panel seam lines) & Anodized Graphite Titanium Materials
    const shellPrimaryMat = new THREE.MeshPhysicalMaterial({
      color: '#F8FAFC',
      map: armorPanelTex,
      roughnessMap: brushedTex,
      metalness: 0.2,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      iridescence: 0.28,
      iridescenceIOR: 1.3,
      transparent: false,
      opacity: 1,
    });
    const shellAccentMat = new THREE.MeshPhysicalMaterial({
      color: '#2563EB',
      metalness: 0.72,
      roughness: 0.16,
      emissive: new THREE.Color('#1D4ED8'),
      emissiveIntensity: 0.34,
      clearcoat: 0.94,
      iridescence: 0.35,
      transparent: false,
      opacity: 1,
    });
    const darkCarbonMat = new THREE.MeshPhysicalMaterial({
      color: '#1E293B',
      roughnessMap: brushedTex,
      metalness: 0.82,
      roughness: 0.28,
      clearcoat: 0.45,
    });
    const chromePistonMat = new THREE.MeshPhysicalMaterial({
      color: '#E2E8F0',
      metalness: 0.96,
      roughness: 0.09,
      anisotropy: 0.65,
      clearcoat: 0.6,
    });
    const copperCoilMat = new THREE.MeshPhysicalMaterial({
      color: '#D97706',
      metalness: 0.92,
      roughness: 0.18,
      anisotropy: 0.55,
      clearcoat: 0.4,
    });
    const skeletonMat = new THREE.MeshPhysicalMaterial({
      color: '#64748B',
      roughnessMap: brushedTex,
      metalness: 0.92,
      roughness: 0.22,
      anisotropy: 0.5,
    });
    const jointMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      metalness: 0.86,
      roughness: 0.28,
    });
    const neuralMat = new THREE.MeshPhysicalMaterial({
      color: '#7C3AED',
      emissive: new THREE.Color('#6D28D9'),
      emissiveIntensity: 1.0,
      bumpMap: corticalBumpTex,
      bumpScale: 0.025,
      roughness: 0.22,
      metalness: 0.18,
      clearcoat: 0.85,
    });
    const energyMat = new THREE.MeshStandardMaterial({
      color: '#F59E0B',
      emissive: new THREE.Color('#D97706'),
      emissiveIntensity: 1.2,
      roughness: 0.18,
      metalness: 0.55,
    });
    const circulationMat = new THREE.MeshStandardMaterial({
      color: '#0891B2',
      emissive: new THREE.Color('#06B6D4'),
      emissiveIntensity: 1.05,
      roughness: 0.16,
      metalness: 0.35,
    });
    const sensorMat = new THREE.MeshPhysicalMaterial({
      color: '#0284C7',
      emissive: new THREE.Color('#38BDF8'),
      emissiveIntensity: 1.25,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
    });
    const glassDomeMat = new THREE.MeshPhysicalMaterial({
      color: '#E0F2FE',
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const computeTex = createCircuitPanelTexture(renderer, '#2563EB', '#E2E8F0');
    const computingMat = new THREE.MeshStandardMaterial({
      map: computeTex,
      emissive: new THREE.Color('#4F46E5'),
      emissiveMap: computeTex,
      emissiveIntensity: 0.85,
      roughness: 0.28,
      metalness: 0.72,
    });
    const coolingMat = new THREE.MeshStandardMaterial({
      color: '#0EA5E9',
      metalness: 0.88,
      roughness: 0.18,
      emissive: new THREE.Color('#0284C7'),
      emissiveIntensity: 0.38,
    });

    const toePlateGeo = createToePlateGeometry();
    const patellaGeo = createPatellaShieldGeometry();
    const bladeGeo = createComputeBladeGeometry();
    const sculptedPalmGeo = createSculptedPalmGeometry();

    // --- 1. ULTRA-DETAILED ARTICULATED LEGS, HYDRAULICS & SPLIT-TOE FEET ---
    [-0.23, 0.23].forEach((sideX, idx) => {
      const sideLabel = idx === 0 ? 'Левая' : 'Правая';
      const legSkeleton = new THREE.Group();
      legSkeleton.position.set(sideX, 0, 0);

      // Heel stabilizer + Instep bridge + Dual split forefoot toe plates
      const heelBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.075, 16), darkCarbonMat);
      heelBlock.position.set(0, 0.04, -0.065);
      legSkeleton.add(heelBlock);

      const instepArch = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.13, 6, 12), skeletonMat);
      instepArch.rotation.x = Math.PI / 2 - 0.15;
      instepArch.position.set(0, 0.058, 0.045);
      legSkeleton.add(instepArch);

      [-0.038, 0.038].forEach((tx) => {
        const toePlate = new THREE.Mesh(toePlateGeo, darkCarbonMat);
        toePlate.position.set(tx, 0.025, 0.145);
        legSkeleton.add(toePlate);
      });

      // Lateral ankle servo caps + bolt heads
      const ankleAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.14, 16), jointMat);
      ankleAxle.rotation.z = Math.PI / 2;
      ankleAxle.position.set(0, 0.125, -0.01);
      legSkeleton.add(ankleAxle);

      [-0.074, 0.074].forEach((ax) => {
        const ankleCap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 12), chromePistonMat);
        ankleCap.rotation.z = Math.PI / 2;
        ankleCap.position.set(ax, 0.125, -0.01);
        legSkeleton.add(ankleCap);
      });

      // Dual titanium shin struts + cross-brace rings
      [-0.026, 0.026].forEach((sx) => {
        const shinStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.56, 12), skeletonMat);
        shinStrut.position.set(sx, 0.42, 0.015);
        legSkeleton.add(shinStrut);
      });
      [0.26, 0.54].forEach((cy) => {
        const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.026, 16), jointMat);
        brace.position.set(0, cy, 0.01);
        legSkeleton.add(brace);
      });

      // Posterior hydraulic damper (sleeve + shiny chrome piston rod + flexible hose)
      const damperCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.28, 12), darkCarbonMat);
      damperCylinder.position.set(0, 0.48, -0.068);
      damperCylinder.rotation.x = 0.08;
      legSkeleton.add(damperCylinder);
      const damperRod = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.28, 10), chromePistonMat);
      damperRod.position.set(0, 0.27, -0.052);
      damperRod.rotation.x = 0.08;
      legSkeleton.add(damperRod);

      const ankleHose = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.52, -0.08),
        new THREE.Vector3(idx === 0 ? -0.06 : 0.06, 0.34, -0.095),
        new THREE.Vector3(0, 0.14, -0.075),
      ]);
      legSkeleton.add(new THREE.Mesh(new THREE.TubeGeometry(ankleHose, 16, 0.009, 8, false), copperCoilMat));

      // Mechanical multi-ring rotary knee joint
      const kneeJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.135, 20), jointMat);
      kneeJoint.rotation.z = Math.PI / 2;
      kneeJoint.position.set(0, 0.72, 0.018);
      legSkeleton.add(kneeJoint);

      [-0.072, 0.072].forEach((kx) => {
        const kneeRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.013, 10, 24), shellAccentMat);
        kneeRing.rotation.y = Math.PI / 2;
        kneeRing.position.set(kx, 0.72, 0.018);
        legSkeleton.add(kneeRing);
        const axlePin = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 12), chromePistonMat);
        axlePin.rotation.z = Math.PI / 2;
        axlePin.position.set(kx * 1.08, 0.72, 0.018);
        legSkeleton.add(axlePin);
      });

      // Dual femur core + chrome actuator + hip gimbal socket
      const femur = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.044, 0.56, 16), skeletonMat);
      femur.position.set(0, 1.02, 0);
      legSkeleton.add(femur);
      const thighRod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 10), chromePistonMat);
      thighRod.position.set(idx === 0 ? -0.052 : 0.052, 1.0, 0.025);
      legSkeleton.add(thighRod);

      const hipBall = new THREE.Mesh(new THREE.SphereGeometry(0.078, 18, 16), jointMat);
      hipBall.position.set(0, 1.3, 0);
      legSkeleton.add(hipBall);
      const hipCollar = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 10, 24), chromePistonMat);
      hipCollar.rotation.x = Math.PI / 2;
      hipCollar.position.set(0, 1.27, 0);
      legSkeleton.add(hipCollar);

      registerPart(
        legSkeleton,
        {
          id: `leg-skel-${idx}`,
          label: `${sideLabel} опора, демпфер и коленный редуктор`,
          system: 'skeleton',
          systemLabel: 'Каркас',
          description: 'Двойная титановая голень, хромированный шток амортизатора, тормозная гидролиния и раздельная стопа.',
          telemetryNote: 'Амортизация: 98%',
        },
        new THREE.Vector3(sideX * 1.45, -0.15, 0)
      );

      // Porcelain-Ceramic Outer Leg Armor Shell
      const legShell = new THREE.Group();
      legShell.position.set(sideX, 0, 0);

      const shinProfile = [
        new THREE.Vector2(0.068, -0.26),
        new THREE.Vector2(0.088, -0.11),
        new THREE.Vector2(0.112, 0.14),
        new THREE.Vector2(0.096, 0.25),
      ];
      const shinGuard = new THREE.Mesh(new THREE.LatheGeometry(shinProfile, 26), shellPrimaryMat);
      shinGuard.position.set(0, 0.43, 0.026);
      legShell.add(shinGuard);

      // Shin collar accent + floating beveled patella shield
      const shinCuff = new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.011, 10, 26), darkCarbonMat);
      shinCuff.rotation.x = Math.PI / 2;
      shinCuff.position.set(0, 0.64, 0.025);
      legShell.add(shinCuff);

      const patella = new THREE.Mesh(patellaGeo, shellPrimaryMat);
      patella.position.set(0, 0.725, 0.088);
      patella.rotation.x = -0.12;
      legShell.add(patella);

      const patellaTrim = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.075, 4, 8), shellAccentMat);
      patellaTrim.position.set(0, 0.725, 0.106);
      legShell.add(patellaTrim);

      const thighProfile = [
        new THREE.Vector2(0.088, -0.25),
        new THREE.Vector2(0.118, 0.0),
        new THREE.Vector2(0.136, 0.22),
        new THREE.Vector2(0.105, 0.27),
      ];
      const thighGuard = new THREE.Mesh(new THREE.LatheGeometry(thighProfile, 26), shellPrimaryMat);
      thighGuard.position.set(0, 1.03, 0.01);
      legShell.add(thighGuard);

      const thighSeam = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.36, 4, 10), shellAccentMat);
      thighSeam.position.set(idx === 0 ? -0.118 : 0.118, 1.03, 0.022);
      legShell.add(thighSeam);

      // Lateral thigh armor fin + micro bolts
      const thighFin = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.22, 4, 10), darkCarbonMat);
      thighFin.position.set(idx === 0 ? -0.118 : 0.118, 1.08, -0.045);
      legShell.add(thighFin);

      registerPart(
        legShell,
        {
          id: `leg-shell-${idx}`,
          label: `${sideLabel} керамическая броня ног`,
          system: 'shell',
          systemLabel: 'Внешняя оболочка',
          description: 'Многопанельные щитки с сервисной расшивкой, наколенный щит и амортизирующая манжета.',
          telemetryNote: 'Целостность: 100%',
        },
        new THREE.Vector3(sideX * 2.4, -0.1, 0.38)
      );
    });

    // --- 2. PELVIS, LUMBAR ACTUATORS, VERTEBRAL SPINE, SCAPULAE & RIB CAGE ---
    const spineGroup = new THREE.Group();
    spineGroup.position.set(0, 1.32, 0);

    const pelvisProfile = [
      new THREE.Vector2(0.18, -0.11),
      new THREE.Vector2(0.28, 0.0),
      new THREE.Vector2(0.25, 0.11),
      new THREE.Vector2(0.0, 0.11),
    ];
    const pelvisMesh = new THREE.Mesh(new THREE.LatheGeometry(pelvisProfile, 28), darkCarbonMat);
    spineGroup.add(pelvisMesh);

    const beltBuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.05, 6), chromePistonMat);
    beltBuckle.rotation.x = Math.PI / 2;
    beltBuckle.position.set(0, 0.03, 0.255);
    spineGroup.add(beltBuckle);

    // Quad lumbar waist actuator pistons (front + lateral)
    [-0.14, 0.14].forEach((wx) => {
      const waistTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.16, 12), darkCarbonMat);
      waistTube.position.set(wx, 0.14, 0.03);
      waistTube.rotation.z = wx * -0.35;
      spineGroup.add(waistTube);
      const waistRod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.22, 10), chromePistonMat);
      waistRod.position.set(wx * 0.9, 0.24, 0.03);
      waistRod.rotation.z = wx * -0.35;
      spineGroup.add(waistRod);
    });

    const spineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.06, -0.02),
      new THREE.Vector3(0, 0.45, -0.055),
      new THREE.Vector3(0, 0.85, -0.03),
      new THREE.Vector3(0, 1.08, 0),
    ]);
    spineGroup.add(new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 32, 0.044, 14, false), skeletonMat));

    for (let v = 0; v < 7; v++) {
      const vy = 0.14 + v * 0.125;
      const vert = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.066, 16), jointMat);
      vert.position.set(0, vy, -0.04);
      spineGroup.add(vert);

      // Posterior spinous process fin on each vertebra
      const spinousFin = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.055, 4, 8), chromePistonMat);
      spinousFin.rotation.x = 0.65;
      spinousFin.position.set(0, vy - 0.01, -0.105);
      spineGroup.add(spinousFin);

      if (v >= 2 && v <= 5) {
        const rib = new THREE.Mesh(
          new THREE.TorusGeometry(0.245 - (v - 2) * 0.014, 0.022, 12, 36, Math.PI * 1.5),
          skeletonMat
        );
        rib.rotation.x = Math.PI / 2;
        rib.rotation.z = -Math.PI * 0.25;
        rib.position.set(0, vy, 0.02);
        spineGroup.add(rib);
      }
    }

    // Posterior Scapulae shoulder blades
    ([-1, 1] as const).forEach((dir) => {
      const scapula = new THREE.Mesh(createScapulaGeometry(dir), skeletonMat);
      scapula.position.set(dir * 0.18, 0.78, -0.16);
      scapula.rotation.y = dir * -0.22;
      spineGroup.add(scapula);
    });

    const clavicleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.43, 0.93, -0.02),
      new THREE.Vector3(-0.18, 0.99, 0.055),
      new THREE.Vector3(0, 0.96, 0.065),
      new THREE.Vector3(0.18, 0.99, 0.055),
      new THREE.Vector3(0.43, 0.93, -0.02),
    ]);
    spineGroup.add(new THREE.Mesh(new THREE.TubeGeometry(clavicleCurve, 32, 0.045, 14, false), darkCarbonMat));

    registerPart(
      spineGroup,
      {
        id: 'spine-skeleton',
        label: 'Позвоночный столб, лопатки и грудная рама',
        system: 'skeleton',
        systemLabel: 'Каркас',
        description: '7 позвонков с остистыми отростками, телескопические приводы талии, лопатки и титановые рёбра.',
        telemetryNote: 'Жёсткость: 420 МПа',
      },
      new THREE.Vector3(0, 0, -0.35)
    );

    // --- 3. ENERGY SYSTEM (Multi-Gimbal Reactor Core + Hex Containment + Copper Busbars) ---
    const energyGroup = new THREE.Group();
    energyGroup.position.set(0, 1.66, 0.065);
    const coreHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.065, 6), darkCarbonMat);
    coreHousing.rotation.x = Math.PI / 2;
    energyGroup.add(coreHousing);
    const coreBezel = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.02, 14, 36), chromePistonMat);
    energyGroup.add(coreBezel);
    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 16, 36), energyMat);
    energyGroup.add(coreRing);
    const coreInnerGyro = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 12, 28), energyMat);
    energyGroup.add(coreInnerGyro);
    const coreSphere = new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 1), energyMat);
    energyGroup.add(coreSphere);

    for (let c = 0; c < 6; c++) {
      const ca = (c / 6) * Math.PI * 2;
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.055, 8), copperCoilMat);
      coil.position.set(Math.cos(ca) * 0.135, Math.sin(ca) * 0.135, 0.015);
      coil.rotation.z = ca + Math.PI / 2;
      energyGroup.add(coil);
    }
    [-0.04, 0.04].forEach((bx) => {
      const busPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 10), copperCoilMat);
      busPipe.position.set(bx, -0.22, -0.02);
      energyGroup.add(busPipe);
    });

    registerPart(
      energyGroup,
      {
        id: 'energy-core',
        label: 'Гексагональное реакторное ядро питания',
        system: 'energy',
        systemLabel: 'Питание',
        description: 'Магнито-турбинный генератор с 6 катушками индукции и двойной медной шиной 48В.',
        telemetryNote: '48.2 В · 340 Вт',
      },
      new THREE.Vector3(0, -0.15, 0.74)
    );

    // --- 4. CIRCULATION SYSTEM (Dual Pump + Reservoir Manifold + 8 Coolant Pulses) ---
    const circGroup = new THREE.Group();
    circGroup.position.set(0, 1.88, 0.03);
    const curveLeft = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.14, -0.32, 0.02),
      new THREE.Vector3(-0.2, -0.05, 0.1),
      new THREE.Vector3(-0.12, 0.24, 0.04),
      new THREE.Vector3(-0.04, 0.44, -0.02),
    ]);
    const curveRight = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, -0.32, 0.02),
      new THREE.Vector3(0.2, -0.05, 0.1),
      new THREE.Vector3(0.12, 0.24, 0.04),
      new THREE.Vector3(0.04, 0.44, -0.02),
    ]);
    circGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curveLeft, 28, 0.018, 10, false), circulationMat));
    circGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curveRight, 28, 0.018, 10, false), circulationMat));

    const circPump = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.14, 20), circulationMat);
    circPump.rotation.z = Math.PI / 2;
    circPump.position.set(0, -0.02, 0.09);
    circGroup.add(circPump);
    [-0.075, 0.075].forEach((px) => {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.01, 8, 20), chromePistonMat);
      collar.rotation.y = Math.PI / 2;
      collar.position.set(px, -0.02, 0.09);
      circGroup.add(collar);
    });

    const coolantPulses: Array<{ mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; phase: number }> = [];
    for (let i = 0; i < 8; i++) {
      const pMesh = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 10), sensorMat);
      circGroup.add(pMesh);
      coolantPulses.push({
        mesh: pMesh,
        curve: i % 2 === 0 ? curveLeft : curveRight,
        phase: (i * 0.125) % 1,
      });
    }

    registerPart(
      circGroup,
      {
        id: 'circulation-loop',
        label: 'Контур циркуляции хладагента',
        system: 'circulation',
        systemLabel: 'Циркуляция',
        description: 'Перистальтический насос и магистрали теплоносителя с 8 активными импульсами потока.',
        telemetryNote: 'Поток: 2.4 л/мин',
      },
      new THREE.Vector3(-0.62, 0.1, 0.55)
    );

    // --- 5. NEURAL SYSTEM (Detailed Convoluted Cranial Brain + Fiber Bundles) ---
    const neuralGroup = new THREE.Group();
    neuralGroup.position.set(0, 1.92, -0.04);
    const spinalCord = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.02, 0.92, 14), neuralMat);
    spinalCord.position.set(0, 0.05, 0);
    neuralGroup.add(spinalCord);

    const cranialBrainGroup = new THREE.Group();
    cranialBrainGroup.position.set(0, 0.66, 0.04);
    [-1, 1].forEach((hs) => {
      const hemiMini = new THREE.Mesh(new THREE.SphereGeometry(0.076, 22, 18), neuralMat);
      hemiMini.scale.set(0.76, 0.88, 1.2);
      hemiMini.position.x = hs * 0.038;
      cranialBrainGroup.add(hemiMini);
    });
    const miniCerebellum = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 12), neuralMat);
    miniCerebellum.scale.set(1.25, 0.72, 0.85);
    miniCerebellum.position.set(0, -0.055, -0.055);
    cranialBrainGroup.add(miniCerebellum);
    neuralGroup.add(cranialBrainGroup);

    const cranialOrbitRing = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.008, 10, 36), sensorMat);
    cranialOrbitRing.position.set(0, 0.66, 0.04);
    neuralGroup.add(cranialOrbitRing);

    const armBranchL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.03, 0.28, 0),
      new THREE.Vector3(-0.28, 0.24, 0),
      new THREE.Vector3(-0.46, -0.1, 0.04),
    ]);
    const armBranchR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.03, 0.28, 0),
      new THREE.Vector3(0.28, 0.24, 0),
      new THREE.Vector3(0.46, -0.1, 0.04),
    ]);
    neuralGroup.add(new THREE.Mesh(new THREE.TubeGeometry(armBranchL, 20, 0.013, 8, false), neuralMat));
    neuralGroup.add(new THREE.Mesh(new THREE.TubeGeometry(armBranchR, 20, 0.013, 8, false), neuralMat));

    registerPart(
      neuralGroup,
      {
        id: 'neural-bus',
        label: 'Нервная оптоволоконная система',
        system: 'neural',
        systemLabel: 'Нейрошина',
        description: 'Двухполушарный краниальный мозг с рельефной корой, мозжечок и спинальная шина.',
        telemetryNote: 'Пропускная шина: 120 Гбит/с',
      },
      new THREE.Vector3(0, 0.45, -0.1)
    );

    // --- 6. COMPUTING SYSTEM (Beveled Tensor Blades + Copper Heatsinks + Optical Bridges) ---
    const computeGroup = new THREE.Group();
    computeGroup.position.set(0, 2.02, -0.22);
    [-0.105, 0.105].forEach((bx) => {
      const blade = new THREE.Mesh(bladeGeo, computingMat);
      blade.position.set(bx, 0, 0);
      computeGroup.add(blade);
      const copperStrip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 8), copperCoilMat);
      copperStrip.position.set(bx + (bx < 0 ? -0.055 : 0.055), 0, 0.032);
      computeGroup.add(copperStrip);
    });
    const bridgeBar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.32, 14), chromePistonMat);
    bridgeBar.rotation.z = Math.PI / 2;
    computeGroup.add(bridgeBar);

    const optCable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.1, 0.18, 0.02),
      new THREE.Vector3(0, 0.28, 0.06),
      new THREE.Vector3(0.1, 0.18, 0.02),
    ]);
    computeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(optCable, 16, 0.009, 8, false), sensorMat));

    registerPart(
      computeGroup,
      {
        id: 'compute-rack',
        label: 'Вычислительный тензорный блок',
        system: 'computing',
        systemLabel: 'Вычислитель',
        description: 'Скошенные тензорные лезвия с медными шинами, хромированным мостом и оптической петлёй.',
        telemetryNote: 'Dual Tensor Blade',
      },
      new THREE.Vector3(0, 0.18, -0.92)
    );

    // --- 7. COOLING SYSTEM (11 Micro-Fins + Copper Heatpipes + Twin Spinning 6-Blade Turbofans) ---
    const coolingGroup = new THREE.Group();
    coolingGroup.position.set(0, 2.16, -0.265);
    for (let f = -5; f <= 5; f++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.24, 0.15), coolingMat);
      fin.position.set(f * 0.028, 0, 0);
      coolingGroup.add(fin);
    }
    const heatpipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, -0.08, -0.02),
      new THREE.Vector3(-0.1, 0.12, 0.02),
      new THREE.Vector3(0.1, 0.12, 0.02),
      new THREE.Vector3(0.22, -0.08, -0.02),
    ]);
    coolingGroup.add(new THREE.Mesh(new THREE.TubeGeometry(heatpipeCurve, 22, 0.012, 8, false), copperCoilMat));

    const coolingFans: THREE.Group[] = [];
    [-0.22, 0.22].forEach((fx) => {
      const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 10, 24), darkCarbonMat);
      shroud.position.set(fx, -0.08, -0.025);
      coolingGroup.add(shroud);

      const fanRotor = new THREE.Group();
      fanRotor.position.set(fx, -0.08, -0.025);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.024, 12), chromePistonMat);
      hub.rotation.x = Math.PI / 2;
      fanRotor.add(hub);
      for (let b = 0; b < 6; b++) {
        const ba = (b / 6) * Math.PI * 2;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.042, 0.004), coolingMat);
        blade.position.set(Math.cos(ba) * 0.028, Math.sin(ba) * 0.028, 0);
        blade.rotation.z = ba + Math.PI / 2;
        blade.rotation.x = 0.45;
        fanRotor.add(blade);
      }
      coolingGroup.add(fanRotor);
      coolingFans.push(fanRotor);
    });

    registerPart(
      coolingGroup,
      {
        id: 'cooling-fins',
        label: 'Радиаторный блок и турбовентиляторы',
        system: 'cooling',
        systemLabel: 'Охлаждение',
        description: '11-пластинчатый теплообменник, медная теплотрубка и два активных 6-лопастных кулера.',
        telemetryNote: 'Активный теплообмен',
      },
      new THREE.Vector3(0.55, 0.32, -0.88)
    );

    // --- 8. CERAMIC CHEST PLATES & STERNUM CREST ---
    ([-1, 1] as const).forEach((dir) => {
      const chestPlate = new THREE.Group();
      chestPlate.position.set(dir * 0.18, 1.98, 0.17);
      const panel = new THREE.Mesh(createBeveledChestGeometry(dir), shellPrimaryMat);
      panel.rotation.y = dir * 0.22;
      chestPlate.add(panel);

      const crest = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.25, 4, 10), shellAccentMat);
      crest.position.set(-dir * 0.055, 0.01, 0.072);
      crest.rotation.z = dir * -0.14;
      chestPlate.add(crest);

      const shoulderFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.12, 16), darkCarbonMat);
      shoulderFlange.rotation.z = Math.PI / 2;
      shoulderFlange.position.set(dir * 0.075, 0.2, -0.04);
      chestPlate.add(shoulderFlange);

      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.018, 6), chromePistonMat);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(dir * 0.08, 0.14, 0.066);
      chestPlate.add(bolt);

      registerPart(
        chestPlate,
        {
          id: `chest-plate-${dir > 0 ? 'r' : 'l'}`,
          label: `${dir < 0 ? 'Левая' : 'Правая'} грудная бронепанель`,
          system: 'shell',
          systemLabel: 'Внешняя оболочка',
          description: 'Многослойная керамическая панель грудного отсека со скошенными кромками и креплениями.',
          telemetryNote: 'Магнитный замок',
        },
        new THREE.Vector3(dir * 0.65, 0.12, 0.68)
      );
    });

    // --- 9. SCULPTED HEAD SHELL WITH OPTICAL DOME & MULTI-RING SENSOR VISOR ---
    const headShell = new THREE.Group();
    headShell.position.set(0, 2.56, 0);

    const jawProfile = [
      new THREE.Vector2(0.0, -0.18),
      new THREE.Vector2(0.098, -0.14),
      new THREE.Vector2(0.15, -0.05),
      new THREE.Vector2(0.178, 0.02),
      new THREE.Vector2(0.156, 0.042),
      new THREE.Vector2(0.0, 0.0),
    ];
    const jawCowl = new THREE.Mesh(new THREE.LatheGeometry(jawProfile, 28), shellPrimaryMat);
    jawCowl.scale.set(0.95, 1.0, 1.08);
    headShell.add(jawCowl);

    const upperDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.184, 30, 24, 0, Math.PI * 2, 0, Math.PI * 0.56),
      glassDomeMat
    );
    upperDome.scale.set(0.95, 1.08, 1.08);
    upperDome.position.y = 0.02;
    headShell.add(upperDome);

    // Titanium cranial halo rim framing the glass dome
    const domeRim = new THREE.Mesh(new THREE.TorusGeometry(0.176, 0.011, 10, 36), chromePistonMat);
    domeRim.rotation.x = Math.PI / 2;
    domeRim.scale.set(0.95, 1.08, 1);
    domeRim.position.y = 0.022;
    headShell.add(domeRim);

    const neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.114, 0.12, 20), darkCarbonMat);
    neckCollar.position.set(0, -0.18, 0.01);
    headShell.add(neckCollar);

    [-0.072, 0.072].forEach((nx) => {
      const neckPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8), chromePistonMat);
      neckPiston.position.set(nx, -0.16, 0.05);
      neckPiston.rotation.z = nx * -1.4;
      headShell.add(neckPiston);
    });

    registerPart(
      headShell,
      {
        id: 'head-cranium',
        label: 'Краниальный оптический шлем',
        system: 'shell',
        systemLabel: 'Внешняя оболочка',
        description: 'Титановый обод купола, шейные сервотяги и сапфировая сфера, открывающая мозг.',
        telemetryNote: 'Экран ЭМИ: активен',
      },
      new THREE.Vector3(0, 0.56, -0.1)
    );

    const sensorGroup = new THREE.Group();
    sensorGroup.position.set(0, 2.56, 0.03);
    const visorArc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.186, 0.186, 0.068, 30, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
      sensorMat
    );
    visorArc.position.set(0, 0.01, 0.02);
    sensorGroup.add(visorArc);

    [-0.064, 0.064].forEach((ox) => {
      const irisRing = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 8, 20), chromePistonMat);
      irisRing.position.set(ox, 0.01, 0.205);
      sensorGroup.add(irisRing);
      const opticLens = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 16), shellAccentMat);
      opticLens.rotation.x = Math.PI / 2;
      opticLens.position.set(ox, 0.01, 0.195);
      sensorGroup.add(opticLens);
    });

    [-0.182, 0.182].forEach((ax) => {
      const audioPod = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.044, 18), darkCarbonMat);
      audioPod.rotation.z = Math.PI / 2;
      audioPod.position.set(ax, 0.01, -0.02);
      sensorGroup.add(audioPod);
      const antennaFin = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.11, 4, 8), chromePistonMat);
      antennaFin.position.set(ax * 1.12, 0.09, -0.03);
      antennaFin.rotation.z = ax < 0 ? 0.18 : -0.18;
      sensorGroup.add(antennaFin);
    });

    const chestRadar = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 10, 24), sensorMat);
    chestRadar.position.set(0, -0.52, 0.215);
    sensorGroup.add(chestRadar);

    registerPart(
      sensorGroup,
      {
        id: 'sensor-visor',
        label: 'Сенсорный визор, антенны и массив датчиков',
        system: 'sensor',
        systemLabel: 'Сенсоры',
        description: 'Оптические камеры с титановыми ирис-кольцами, LiDAR и боковые антенны телеметрии.',
        telemetryNote: 'Захват: 360°',
      },
      new THREE.Vector3(0, 0.42, 0.82)
    );

    // --- 10. ARTICULATED ARMS & 3-PHALANX MECHANICAL HANDS ---
    [-1, 1].forEach((dir) => {
      const sideLabel = dir < 0 ? 'Левая' : 'Правая';
      const armGroup = new THREE.Group();
      armGroup.position.set(dir * 0.47, 2.22, 0);

      // Multi-tiered shoulder pauldron + rotary socket collar
      const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 14), darkCarbonMat);
      armGroup.add(shoulderBall);

      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(0.132, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.65),
        shellPrimaryMat
      );
      pauldron.rotation.z = dir * -0.35;
      armGroup.add(pauldron);

      const pauldronTrim = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.013, 10, 28), shellAccentMat);
      pauldronTrim.rotation.x = Math.PI / 2;
      pauldronTrim.rotation.y = dir * 0.35;
      pauldronTrim.position.y = -0.02;
      armGroup.add(pauldronTrim);

      // Sculpted bicep shell + exposed chrome actuator piston
      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.35, 20), shellPrimaryMat);
      upperArm.position.set(dir * 0.03, -0.22, 0);
      upperArm.rotation.z = dir * -0.1;
      armGroup.add(upperArm);

      const bicepPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.28, 10), chromePistonMat);
      bicepPiston.position.set(dir * 0.075, -0.22, 0.035);
      bicepPiston.rotation.z = dir * -0.1;
      armGroup.add(bicepPiston);

      // Elbow rotary drum + side bearings
      const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.1, 18), darkCarbonMat);
      elbow.rotation.z = Math.PI / 2;
      elbow.position.set(dir * 0.05, -0.44, 0.02);
      armGroup.add(elbow);
      const elbowCap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.115, 14), chromePistonMat);
      elbowCap.rotation.z = Math.PI / 2;
      elbowCap.position.set(dir * 0.05, -0.44, 0.02);
      armGroup.add(elbowCap);

      // Sculpted forearm gauntlet + wrist telemetry ring
      const forearmProfile = [
        new THREE.Vector2(0.044, -0.18),
        new THREE.Vector2(0.065, -0.02),
        new THREE.Vector2(0.076, 0.14),
        new THREE.Vector2(0.056, 0.18),
      ];
      const forearm = new THREE.Mesh(new THREE.LatheGeometry(forearmProfile, 24), shellPrimaryMat);
      forearm.position.set(dir * 0.06, -0.64, 0.06);
      forearm.rotation.x = -0.2;
      armGroup.add(forearm);

      const wristCuff = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.009, 8, 22), shellAccentMat);
      wristCuff.rotation.x = Math.PI / 2 - 0.2;
      wristCuff.position.set(dir * 0.06, -0.78, 0.09);
      armGroup.add(wristCuff);

      // 3-Phalanx Articulated Mechanical Hand
      const handGroup = new THREE.Group();
      handGroup.position.set(dir * 0.06, -0.84, 0.1);
      const palm = new THREE.Mesh(sculptedPalmGeo, darkCarbonMat);
      handGroup.add(palm);

      const dorsalShield = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.032, 4, 10), shellPrimaryMat);
      dorsalShield.scale.set(1.25, 1, 0.45);
      dorsalShield.position.set(0, 0.005, 0.018);
      handGroup.add(dorsalShield);

      for (let f = 0; f < 4; f++) {
        const fx = (f - 1.5) * 0.018;
        const fingerLenScale = f === 1 || f === 2 ? 1.12 : f === 3 ? 0.85 : 0.98;
        const fingerRoot = new THREE.Group();
        fingerRoot.position.set(fx, -0.048, 0.004);
        fingerRoot.rotation.x = 0.22;

        // Knuckle pin + Proximal + Middle + Distal phalanges
        const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), chromePistonMat);
        fingerRoot.add(knuckle);

        const prox = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.0065, 0.022 * fingerLenScale, 4, 8),
          shellPrimaryMat
        );
        prox.position.y = -0.017 * fingerLenScale;
        fingerRoot.add(prox);

        const midGroup = new THREE.Group();
        midGroup.position.y = -0.034 * fingerLenScale;
        midGroup.rotation.x = 0.34;
        const midJoint = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 6), jointMat);
        midGroup.add(midJoint);
        const midSeg = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.0055, 0.016 * fingerLenScale, 4, 8),
          darkCarbonMat
        );
        midSeg.position.y = -0.013 * fingerLenScale;
        midGroup.add(midSeg);

        const distTip = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.0048, 0.012 * fingerLenScale, 4, 8),
          shellPrimaryMat
        );
        distTip.position.set(0, -0.028 * fingerLenScale, 0.004);
        distTip.rotation.x = 0.32;
        midGroup.add(distTip);

        fingerRoot.add(midGroup);
        handGroup.add(fingerRoot);
      }

      // 2-Phalanx Opposable Thumb
      const thumbRoot = new THREE.Group();
      thumbRoot.position.set(-dir * 0.04, -0.014, 0.016);
      thumbRoot.rotation.z = dir * 0.58;
      thumbRoot.rotation.x = 0.28;
      const thumbJoint = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), chromePistonMat);
      thumbRoot.add(thumbJoint);
      const thumbProx = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.02, 4, 8), shellAccentMat);
      thumbProx.position.y = -0.016;
      thumbRoot.add(thumbProx);
      const thumbDist = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.016, 4, 8), shellPrimaryMat);
      thumbDist.position.set(0, -0.035, 0.005);
      thumbDist.rotation.x = 0.35;
      thumbRoot.add(thumbDist);
      handGroup.add(thumbRoot);

      armGroup.add(handGroup);

      registerPart(
        armGroup,
        {
          id: `arm-${dir < 0 ? 'l' : 'r'}`,
          label: `${sideLabel} рука-манипулятор (3-фаланговая кисть)`,
          system: 'shell',
          systemLabel: 'Внешняя оболочка',
          description: 'Многосуставной манипулятор с поршнем бицепса, локтевым редуктором и 3-фаланговыми пальцами.',
          telemetryNote: 'Степеней свободы: 14',
        },
        new THREE.Vector3(dir * 0.9, 0.16, 0.18)
      );
    });

    // Raycasting on Click
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableObjects, true);
      if (hits.length > 0) {
        let cur: THREE.Object3D | null = hits[0].object;
        while (cur && !cur.userData?.partSpec) {
          cur = cur.parent;
        }
        if (cur?.userData?.partSpec) {
          setSelectedPart(cur.userData.partSpec as BodyPartSpec);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let lastHoverRay = 0;
    const onPointerMove = (e: PointerEvent) => {
      const now = Date.now();
      if (now - lastHoverRay < 60) return;
      lastHoverRay = now;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableObjects, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    const targetCamPos = new THREE.Vector3();
    const targetLookAt = new THREE.Vector3();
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

    const tmpVec = new THREE.Vector3();

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const s = stateRef.current;

      if (s.viewMode === 'solid') {
        shellPrimaryMat.transparent = false;
        shellPrimaryMat.opacity = 1;
        shellPrimaryMat.wireframe = false;
        shellPrimaryMat.depthWrite = true;
        shellAccentMat.transparent = false;
        shellAccentMat.opacity = 1;
        shellAccentMat.wireframe = false;
      } else if (s.viewMode === 'transparent') {
        shellPrimaryMat.transparent = true;
        shellPrimaryMat.opacity = 0.24;
        shellPrimaryMat.wireframe = false;
        shellPrimaryMat.depthWrite = false;
        shellAccentMat.transparent = true;
        shellAccentMat.opacity = 0.52;
        shellAccentMat.wireframe = false;
      } else {
        shellPrimaryMat.transparent = true;
        shellPrimaryMat.opacity = 0.34;
        shellPrimaryMat.wireframe = true;
        shellPrimaryMat.depthWrite = false;
        shellAccentMat.transparent = true;
        shellAccentMat.opacity = 0.72;
        shellAccentMat.wireframe = true;
      }

      for (const node of explodableNodes) {
        const isVisible =
          node.layerKey === 'shell'
            ? s.showShell
            : Boolean(s.visibleSystems[node.layerKey]);
        node.object.visible = isVisible;

        const tx = node.basePos.x + node.explodeVec.x * s.explodeRatio;
        const ty = node.basePos.y + node.explodeVec.y * s.explodeRatio;
        const tz = node.basePos.z + node.explodeVec.z * s.explodeRatio;
        node.object.position.x = THREE.MathUtils.damp(node.object.position.x, tx, 6.5, delta);
        node.object.position.y = THREE.MathUtils.damp(node.object.position.y, ty, 6.5, delta);
        node.object.position.z = THREE.MathUtils.damp(node.object.position.z, tz, 6.5, delta);
      }

      for (const pulse of coolantPulses) {
        const t = (elapsed * 0.42 + pulse.phase) % 1;
        pulse.curve.getPointAt(t, tmpVec);
        pulse.mesh.position.copy(tmpVec);
      }
      for (const fan of coolingFans) {
        fan.rotation.z += delta * 11.5;
      }
      coreRing.rotation.z += delta * 0.9;
      coreInnerGyro.rotation.x += delta * 1.4;
      coreInnerGyro.rotation.y += delta * 1.1;
      coreSphere.rotation.y += delta * 1.25;
      cranialBrainGroup.rotation.y -= delta * 0.65;
      cranialBrainGroup.scale.setScalar(1 + Math.sin(elapsed * 3.1) * 0.07);
      cranialOrbitRing.rotation.x = Math.PI * 0.4 + Math.sin(elapsed * 1.7) * 0.32;
      cranialOrbitRing.rotation.y += delta * 1.25;
      rootGroup.position.y = Math.sin(elapsed * 1.3) * 0.01;

      if (s.cameraAnimating) {
        if (s.cameraPreset === 'front') {
          targetCamPos.set(1.0, 2.0, 4.55);
          targetLookAt.set(0, 1.48, 0);
        } else if (s.cameraPreset === 'profile') {
          targetCamPos.set(4.4, 1.9, 1.1);
          targetLookAt.set(0, 1.5, 0);
        } else if (s.cameraPreset === 'top') {
          targetCamPos.set(0.1, 5.1, 2.0);
          targetLookAt.set(0, 1.45, 0);
        } else {
          targetCamPos.set(0.6, 2.0, 1.95);
          targetLookAt.set(0, 1.88, 0);
        }
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPos.x, 5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPos.y, 5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPos.z, 5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLookAt.x, 5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLookAt.y, 5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLookAt.z, 5, delta);
        if (camera.position.distanceTo(targetCamPos) < 0.04) {
          s.cameraAnimating = false;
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
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      disposeObjectTree(scene);
      cleanupEnv();
      renderer.dispose();
    };
  }, []);

  const toggleSystem = (id: ShivaBodySystemId) => {
    setVisibleSystems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="relative w-full h-[640px] lg:h-[720px] rounded-2xl overflow-hidden border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] shadow-xs">
      <div ref={mountRef} className="w-full h-full" />

      {webGlUnavailable && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#F8FAFC] dark:bg-[#0B0C0E] text-[#0F172A] dark:text-[#F4F1EA]">
          <Eye className="w-10 h-10 text-[#1D4ED8] mb-2" />
          <p className="font-serif text-base font-semibold">3D-анатомия Арчи (WebGL недоступен)</p>
          <p className="text-xs text-[#64748B] dark:text-[#848077] mt-1 max-w-md">
            Откройте вкладку «Анатомия» для подробного разбора модулей без 3D-ускорения.
          </p>
        </div>
      )}

      {/* Minimal Top Bar */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between gap-4">
        <div className="pointer-events-auto px-4 py-2 rounded-xl bg-white/95 dark:bg-[#121418]/95 border border-[#E2E8F0] dark:border-[#262A33] shadow-sm text-xs text-slate-600 dark:text-[#B8B3A8] flex items-center gap-2.5">
          <span className="font-semibold text-slate-900 dark:text-[#F4F1EA] whitespace-nowrap">{modeTitle}</span>
          <span aria-hidden="true" className="text-slate-300 dark:text-[#444A54]">·</span>
          <span className="text-blue-700 dark:text-blue-400 font-medium whitespace-nowrap">Арчи</span>
          <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-[#444A54]">·</span>
          <span className="hidden sm:inline text-slate-500 dark:text-[#848077]">
            Нажмите на модуль для осмотра
          </span>
        </div>

        <button
          onClick={() => applyCameraPreset('front')}
          className="pointer-events-auto px-3.5 py-2 rounded-xl bg-white/95 dark:bg-[#121418]/95 border border-[#E2E8F0] dark:border-[#262A33] shadow-sm hover:border-slate-300 dark:hover:border-[#3A404D] text-xs font-medium text-slate-700 dark:text-[#D5D0C5] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5 text-slate-500 dark:text-[#848077]" />
          <span>Сброс камеры</span>
        </button>
      </div>

      {/* Compact Inspected Part Card tucked cleanly top-right */}
      {selectedPart && (
        <div className="absolute top-16 right-4 w-[min(328px,88vw)] px-4 py-3.5 rounded-2xl bg-white/95 dark:bg-[#121418]/95 border border-[#E2E8F0] dark:border-[#262A33] shadow-md text-xs text-slate-700 dark:text-[#B8B3A8] space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-semibold text-slate-900 dark:text-[#F4F1EA]">{selectedPart.label}</div>
              <div className="text-[11px] text-blue-700 dark:text-blue-400 font-medium mt-0.5">
                {selectedPart.systemLabel} · {selectedPart.telemetryNote}
              </div>
            </div>
            <button
              onClick={() => setSelectedPart(null)}
              className="text-[11px] text-slate-500 dark:text-[#848077] hover:text-slate-900 dark:hover:text-[#F4F1EA] cursor-pointer"
            >
              Закрыть
            </button>
          </div>
          <p className="text-slate-600 dark:text-[#B8B3A8] leading-relaxed pt-1 border-t border-slate-100 dark:border-[#262A33]">{selectedPart.description}</p>
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 transition-transform duration-200 w-[min(920px,94vw)] ${
          dockCollapsed ? 'bottom-3 translate-y-[calc(100%-30px)]' : 'bottom-4 translate-y-0'
        }`}
      >
        <div className="flex justify-center mb-1">
          <button
            onClick={() => setDockCollapsed((p) => !p)}
            className="px-3.5 py-1 rounded-t-xl bg-white/95 dark:bg-[#121418]/95 border border-b-0 border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-slate-600 dark:text-[#B8B3A8] hover:text-slate-900 dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer shadow-xs"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? 'Показать управление' : 'Свернуть панель'}</span>
          </button>
        </div>

        <div className="rounded-2xl bg-white/95 dark:bg-[#121418]/95 border border-[#E2E8F0] dark:border-[#262A33] shadow-md p-3.5 space-y-2.5 text-xs text-slate-700 dark:text-[#B8B3A8]">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33]">
              {(
                [
                  { id: 'solid', label: 'Корпус' },
                  { id: 'transparent', label: 'Прозрачный' },
                  { id: 'xray', label: 'Рентген' },
                ] as const
              ).map((vm) => (
                <button
                  key={vm.id}
                  onClick={() => setViewMode(vm.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    viewMode === vm.id
                      ? 'bg-white dark:bg-[#1A1D23] text-slate-900 dark:text-[#F4F1EA] shadow-xs'
                      : 'text-slate-600 dark:text-[#848077] hover:text-slate-900 dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {vm.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 min-w-[200px] flex-1 max-w-[270px]">
              <span className="text-[11px] text-slate-600 dark:text-[#B8B3A8] whitespace-nowrap font-medium">Разбор слоёв</span>
              <input
                type="range"
                min={0}
                max={100}
                value={explodePercent}
                onChange={(e) => setExplodePercent(Number(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
                aria-label="Разбор слоёв"
              />
              <span className="font-mono text-[11px] text-slate-800 dark:text-[#F4F1EA] font-semibold tabular-nums w-8 text-right">
                {explodePercent}%
              </span>
            </div>

            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'front', label: 'Фронт' },
                  { id: 'profile', label: 'Профиль' },
                  { id: 'core', label: 'Ядро' },
                  { id: 'top', label: 'Сверху' },
                ] as const
              ).map((cam) => (
                <button
                  key={cam.id}
                  onClick={() => applyCameraPreset(cam.id)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] whitespace-nowrap cursor-pointer transition-colors ${
                    cameraPreset === cam.id
                      ? 'border-blue-200 dark:border-blue-500/40 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 font-semibold'
                      : 'border-slate-200 dark:border-[#262A33] text-slate-600 dark:text-[#B8B3A8] hover:text-slate-900 dark:hover:text-[#F4F1EA] bg-white dark:bg-[#0B0C0E]'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
            <span className="text-[11px] text-slate-500 dark:text-[#848077] mr-1 font-medium">Системы:</span>
            <button
              onClick={() => setShowShell((p) => !p)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border whitespace-nowrap cursor-pointer flex items-center gap-1 transition-colors ${
                showShell
                  ? 'border-slate-900 dark:border-[#F4F1EA] bg-slate-900 dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E]'
                  : 'border-slate-200 dark:border-[#262A33] bg-slate-50 dark:bg-[#0B0C0E] text-slate-400 dark:text-[#66635B]'
              }`}
            >
              <Eye className="w-3 h-3" />
              Оболочка
            </button>

            {(Object.keys(SYSTEM_META) as ShivaBodySystemId[]).map((sysId) => {
              const active = visibleSystems[sysId];
              const meta = SYSTEM_META[sysId];
              return (
                <button
                  key={sysId}
                  onClick={() => toggleSystem(sysId)}
                  title={meta.shortDesc}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'border-blue-200 dark:border-blue-500/40 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300'
                      : 'border-slate-200 dark:border-[#262A33] bg-slate-50 dark:bg-[#0B0C0E] text-slate-400 dark:text-[#66635B]'
                  }`}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
