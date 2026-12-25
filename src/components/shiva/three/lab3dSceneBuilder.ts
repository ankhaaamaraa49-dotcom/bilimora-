import * as THREE from 'three';
import {
  createBrushedMetalTexture,
  createDegreeDialTexture,
  createRadialShadowTexture,
} from './shiva3dShared.ts';
import type { Language } from '../../../i18n/translations.ts';

export type LabPartCategory =
  | 'glassware'
  | 'reagent'
  | 'physics'
  | 'optics'
  | 'electro'
  | 'analytical'
  | 'tool';

export interface LabGrabbableItem {
  id: string;
  root: THREE.Object3D;
  hitTargets: THREE.Object3D[];
  homeLocalPos: [number, number, number];
  homeRotY: number;
  liftOffset: number;
  category: LabPartCategory;
  reagentSymbol?: string;
  names: Record<Language, string>;
}

export interface Lab3DHandles {
  root: THREE.Group;
  benchY: number;
  grabbables: LabGrabbableItem[];
  selectionHaloMesh: THREE.Mesh;
  // Physics rig handles
  dynamometerSpring: THREE.Mesh;
  dynamometerNeedleGroup: THREE.Group;
  dynamometerHookGroup: THREE.Group;
  primaryWeightBody: THREE.Mesh;
  primaryWeightGroup: THREE.Group;
  secondarySpringMesh: THREE.Mesh;
  secondaryWeightGroup: THREE.Group;
  couplingBadgeGroup: THREE.Group;
  gravityArrow: THREE.Group;
  elasticArrow: THREE.Group;
  clickableWeightMesh: THREE.Mesh;
  pendulumArmGroup: THREE.Group;
  balanceGroup: THREE.Group;
  balanceBeamGroup: THREE.Group;
  calWeightMeshes: Record<number, THREE.Group>;
  hookStackedWeights: Record<number, THREE.Group>;
  balanceLeftPanWeights: Record<number, THREE.Group>;
  // Chemistry rig handles
  chemGroup: THREE.Group;
  erlenFlaskGroup: THREE.Group;
  erlenmeyerLiquid: THREE.Mesh;
  erlenmeyerLiquidMat: THREE.MeshPhysicalMaterial;
  erlenmeyerMeniscus: THREE.Mesh;
  erlenmeyerVortexMesh: THREE.Mesh;
  stirBarMesh: THREE.Mesh;
  buretteLiquid: THREE.Mesh;
  buretteValveHandle: THREE.Mesh;
  buretteDropMesh: THREE.Mesh;
  hotplateTopMat: THREE.MeshStandardMaterial;
  hotplateCoilMat: THREE.MeshStandardMaterial;
  hotplateLedMat: THREE.MeshStandardMaterial;
  roundFlaskGroup: THREE.Group;
  roundFlaskLiquidMat: THREE.MeshPhysicalMaterial;
  bunsenFlameOuter: THREE.Mesh;
  bunsenFlameInner: THREE.Mesh;
  bunsenFlameMat: THREE.MeshBasicMaterial;
  bunsenPointLight: THREE.PointLight;
  distillateDropMesh: THREE.Mesh;
  // Element-drop reaction FX handles
  droppedSampleMesh: THREE.Mesh;
  droppedSampleMat: THREE.MeshStandardMaterial;
  splashRingMesh: THREE.Mesh;
  splashRingMat: THREE.MeshBasicMaterial;
  reactionFlameGroup: THREE.Group;
  reactionFlameOuterMat: THREE.MeshBasicMaterial;
  reactionFlameInnerMat: THREE.MeshBasicMaterial;
  precipitateInstanced: THREE.InstancedMesh;
  precipitateMat: THREE.MeshStandardMaterial;
  bubbleInstanced: THREE.InstancedMesh;
  vaporInstanced: THREE.InstancedMesh;
  // Virtual explosion FX handles
  explosionGroup: THREE.Group;
  explosionFlashCore: THREE.Mesh;
  explosionFlashCoreMat: THREE.MeshBasicMaterial;
  explosionFireballMesh: THREE.Mesh;
  explosionFireballMat: THREE.MeshBasicMaterial;
  explosionShockRingA: THREE.Mesh;
  explosionShockRingAMat: THREE.MeshBasicMaterial;
  explosionShockRingB: THREE.Mesh;
  explosionShockRingBMat: THREE.MeshBasicMaterial;
  explosionLight: THREE.PointLight;
  explosionSparksInstanced: THREE.InstancedMesh;
  explosionSparksMat: THREE.MeshBasicMaterial;
  explosionSmokeInstanced: THREE.InstancedMesh;
  explosionSmokeMat: THREE.MeshStandardMaterial;
  explosionDropletsInstanced: THREE.InstancedMesh;
  explosionDropletsMat: THREE.MeshStandardMaterial;
  // Live Canvas LCD updaters
  updateHotplateLcd: (tempC: number, rpm: number) => void;
  updatePhLcd: (ph: number, label: string) => void;
  updateOscilloscopeLcd: (freqHz: number, ampV: number, phase: number, active: boolean) => void;
  updateGeigerLcd: (cpm: number, doseUSvH: number) => void;
  // Optics Bench handles
  prismRotaryGroup: THREE.Group;
  clickablePrismMesh: THREE.Mesh;
  laserEmitterDotMat: THREE.MeshBasicMaterial;
  laserIncidentBeam: THREE.Mesh;
  laserIncidentMat: THREE.MeshBasicMaterial;
  laserMonoBeam: THREE.Mesh;
  laserMonoMat: THREE.MeshBasicMaterial;
  laserMonoSpot: THREE.Mesh;
  laserMonoSpotMat: THREE.MeshBasicMaterial;
  dispersionRays: Array<{
    beam: THREE.Mesh;
    beamMat: THREE.MeshBasicMaterial;
    spot: THREE.Mesh;
    spotMat: THREE.MeshBasicMaterial;
    wlNm: number;
  }>;
  // Electricity & Electrolysis handles
  clickableSwitchMesh: THREE.Mesh;
  knifeBladeGroup: THREE.Group;
  ammeterNeedleGroup: THREE.Group;
  bulbFilamentMat: THREE.MeshStandardMaterial;
  bulbGlassMat: THREE.MeshPhysicalMaterial;
  bulbPointLight: THREE.PointLight;
  electroBubbleInstanced: THREE.InstancedMesh;
  updateElectroLcd: (voltageV: number, currentA: number, powerW: number, closed: boolean) => void;
  // New Extended Analytical & Physics Instruments
  centrifugeRotorGroup: THREE.Group;
  compassNeedleGroup: THREE.Group;
  compassBodyGroup: THREE.Group;
  circuitWireAnchorGroup: THREE.Group;
  geigerBodyGroup: THREE.Group;
  uraniumSampleGroup: THREE.Group;
  // Center Apparatus: Microscope & Stopwatch
  clickableMicroscopeMesh: THREE.Mesh;
  microscopeTurretGroup: THREE.Group;
  clickableStopwatchMesh: THREE.Mesh;
  updateStopwatchLcd: (seconds: number, running: boolean) => void;
  // Camera preset targets
  presets: Record<
    'overview' | 'physics' | 'chemistry' | 'optics' | 'electro' | 'top' | 'shelf',
    { pos: THREE.Vector3; target: THREE.Vector3 }
  >;
  dispose: () => void;
}

function createTiledFloorTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#111824';
    ctx.fillRect(0, 0, 512, 512);
    const tile = 128;
    for (let y = 0; y < 512; y += tile) {
      for (let x = 0; x < 512; x += tile) {
        const checker = ((x / tile) + (y / tile)) % 2 === 0;
        ctx.fillStyle = checker ? '#141c2a' : '#101723';
        ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.04)';
        ctx.fillRect(x + 4, y + 4, tile - 8, 3);
      }
    }
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 512; i += tile) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createBenchGridTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich dark phenolic laboratory slate
    const bg = ctx.createLinearGradient(0, 0, 1536, 512);
    bg.addColorStop(0, '#192231');
    bg.addColorStop(0.5, '#1F2937');
    bg.addColorStop(1, '#182130');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1536, 512);

    for (let i = 0; i < 2200; i++) {
      const px = (i * 197) % 1536;
      const py = (i * 113) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(px, py, 2, 2);
    }

    const opticsGlow = ctx.createRadialGradient(170, 256, 15, 170, 256, 200);
    opticsGlow.addColorStop(0, 'rgba(168, 85, 247, 0.14)');
    opticsGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = opticsGlow;
    ctx.fillRect(0, 0, 340, 512);

    const physGlow = ctx.createRadialGradient(510, 256, 20, 510, 256, 240);
    physGlow.addColorStop(0, 'rgba(59, 130, 246, 0.14)');
    physGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = physGlow;
    ctx.fillRect(280, 0, 460, 512);

    const chemGlow = ctx.createRadialGradient(1025, 256, 20, 1025, 256, 260);
    chemGlow.addColorStop(0, 'rgba(20, 184, 166, 0.14)');
    chemGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = chemGlow;
    ctx.fillRect(740, 0, 540, 512);

    const electroGlow = ctx.createRadialGradient(1375, 256, 15, 1375, 256, 200);
    electroGlow.addColorStop(0, 'rgba(245, 158, 11, 0.14)');
    electroGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = electroGlow;
    ctx.fillRect(1200, 0, 336, 512);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1536; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1536, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= 1536; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1536, y);
      ctx.stroke();
    }

    // Zone Dividers
    [304, 768, 1232].forEach((dx) => {
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(dx, 22);
      ctx.lineTo(dx, 490);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('ZONE O · OPTICS & PRISM', 26, 484);
    ctx.fillText('ZONE A · MECHANICS & MICROSCOPY', 326, 484);
    ctx.fillText('ZONE B · ANALYTICAL CHEMISTRY', 790, 484);
    ctx.fillText('ZONE E · OHM & ELECTROLYSIS', 1252, 484);

    ctx.strokeStyle = 'rgba(168, 85, 247, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, 18, 274, 476);
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.28)';
    ctx.strokeRect(318, 18, 436, 476);
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.28)';
    ctx.strokeRect(782, 18, 436, 476);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
    ctx.strokeRect(1246, 18, 274, 476);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createAmmeterDialTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(128, 152, 92, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    for (let i = 0; i <= 15; i++) {
      const a = Math.PI * 1.15 + (i / 15) * (Math.PI * 0.7);
      const major = i % 5 === 0;
      const r1 = 92;
      const r2 = major ? 72 : 82;
      ctx.strokeStyle = i >= 12 ? '#DC2626' : '#0F172A';
      ctx.lineWidth = major ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * r1, 152 + Math.sin(a) * r1);
      ctx.lineTo(128 + Math.cos(a) * r2, 152 + Math.sin(a) * r2);
      ctx.stroke();
      if (major) {
        ctx.fillStyle = i >= 12 ? '#DC2626' : '#0F172A';
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(i / 5), 128 + Math.cos(a) * 54, 158 + Math.sin(a) * 54);
      }
    }
    ctx.fillStyle = '#1E3A8A';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('A (DC)', 128, 198);
    ctx.fillStyle = '#64748B';
    ctx.font = '13px monospace';
    ctx.fillText('0 - 3.0 AMP', 128, 222);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createOakGrainTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#7C5436';
    ctx.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 256; y += 2) {
      const wave = Math.sin(y * 0.08) * 10;
      const shade = Math.floor(96 + Math.sin(y * 0.21 + wave * 0.1) * 20);
      ctx.fillStyle = `rgb(${shade + 22}, ${shade - 12}, ${shade - 38})`;
      ctx.fillRect(0, y, 512, 2);
    }
    ctx.strokeStyle = 'rgba(48, 28, 14, 0.22)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 28; i++) {
      const baseY = (i * 11) % 256;
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 24) {
        const y = baseY + Math.sin(x * 0.015 + i) * 6;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createHammertoneBumpTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      const x = (i * 53) % 256;
      const y = (i * 97) % 256;
      const r = 2 + (i % 5);
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, i % 2 === 0 ? '#A8A8A8' : '#585858');
      grad.addColorStop(1, '#808080');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createNewtonScaleTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 512);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
    ctx.fillRect(54, 18, 148, 476);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 3;
    ctx.strokeRect(54, 18, 148, 476);

    // Header band
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(54, 18, 148, 34);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('N    |   g', 128, 41);

    ctx.textAlign = 'left';
    for (let i = 0; i <= 20; i++) {
      const y = 72 + (i / 20) * 394;
      const isMajor = i % 2 === 0;
      const val = i / 2;
      ctx.strokeStyle = val >= 8 ? '#DC2626' : isMajor ? '#0F172A' : '#64748B';
      ctx.lineWidth = isMajor ? 2.6 : 1.2;

      // Left N ticks
      ctx.beginPath();
      ctx.moveTo(60, y);
      ctx.lineTo(isMajor ? 92 : 78, y);
      ctx.stroke();

      // Right g ticks
      ctx.beginPath();
      ctx.moveTo(196, y);
      ctx.lineTo(isMajor ? 168 : 180, y);
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = val >= 8 ? '#DC2626' : '#0F172A';
        ctx.font = 'bold 15px monospace';
        ctx.fillText(String(val), 96, y + 5);
        ctx.fillStyle = '#475569';
        ctx.font = '12px monospace';
        ctx.fillText(String(Math.round(val * 102)), 134, y + 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createMillimeterRulerTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 128, 0);
    grad.addColorStop(0, '#E2E8F0');
    grad.addColorStop(0.5, '#F8FAFC');
    grad.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 512);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 124, 508);

    ctx.fillStyle = '#1D4ED8';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('mm', 80, 26);

    for (let i = 0; i <= 30; i++) {
      const y = 38 + (i / 30) * 448;
      const major = i % 5 === 0;
      ctx.strokeStyle = major ? '#0F172A' : '#64748B';
      ctx.lineWidth = major ? 2.4 : 1.1;
      ctx.beginPath();
      ctx.moveTo(6, y);
      ctx.lineTo(major ? 46 : 26, y);
      ctx.stroke();

      if (major) {
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 15px monospace';
        ctx.fillText(String(i * 10), 54, y + 5);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createFlaskGradTexture(
  renderer: THREE.WebGLRenderer,
  labels: string[],
  alignRight = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.font = 'bold 16px monospace';

    labels.forEach((lbl, idx) => {
      const y = 216 - (idx * 176) / Math.max(1, labels.length - 1);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      if (alignRight) {
        ctx.moveTo(116, y);
        ctx.lineTo(156, y);
        ctx.stroke();
        ctx.fillText(lbl, 50, y + 5);
      } else {
        ctx.moveTo(92, y);
        ctx.lineTo(132, y);
        ctx.stroke();
        ctx.fillText(lbl, 138, y + 5);
      }
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createBottleLabelTexture(
  renderer: THREE.WebGLRenderer,
  formula: string,
  subtitle: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 256, 28);
    ctx.fillRect(0, 146, 256, 14);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 152);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BILIMORA REAGENT', 128, 19);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText(formula, 128, 92);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(subtitle, 128, 126);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createHelixSpringGeometry(
  coils: number,
  coilRadius: number,
  wireRadius: number,
  restHeight: number
): THREE.TubeGeometry {
  const points: THREE.Vector3[] = [];
  const totalSteps = coils * 20;
  for (let i = 0; i <= totalSteps; i++) {
    const t = i / totalSteps;
    const angle = t * coils * Math.PI * 2;
    const y = -t * restHeight;
    const endEnvelope = t < 0.05 ? t / 0.05 : t > 0.95 ? (1 - t) / 0.05 : 1;
    const r = coilRadius * endEnvelope;
    points.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, totalSteps, wireRadius, 10, false);
}

function createForceArrow(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.3,
  });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.022, 16), mat);
  collar.position.y = 0.011;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.98, 14), mat);
  shaft.position.y = 0.5;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.11, 18), mat);
  head.position.y = 1.04;
  g.add(collar, shaft, head);
  return g;
}

export function buildPhysicsChemistryLabScene(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  lang: Language = 'ru'
): Lab3DHandles {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };
  const grabbables: LabGrabbableItem[] = [];
  const registerGrabbable = (
    id: string,
    obj: THREE.Object3D,
    category: LabPartCategory,
    names: Record<Language, string>,
    liftOffset: number = 0.085,
    reagentSymbol?: string
  ) => {
    const hitTargets: THREE.Object3D[] = [];
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh && !child.userData.grabbableId && !child.userData.ignoreGrab) {
        child.userData.grabbableId = id;
        hitTargets.push(child);
      }
    });
    grabbables.push({
      id,
      root: obj,
      hitTargets,
      homeLocalPos: [obj.position.x, obj.position.y, obj.position.z],
      homeRotY: obj.rotation.y,
      liftOffset,
      category,
      reagentSymbol,
      names,
    });
  };

  // Procedural surface textures
  const brushedSteelTex = track(createBrushedMetalTexture(renderer));
  const hammertoneTex = track(createHammertoneBumpTexture(renderer));
  const oakTex = track(createOakGrainTexture(renderer));
  const floorTex = track(createTiledFloorTexture(renderer));

  // Rich Differentiated PBR Materials (>=0.25 roughness separation between adjacent parts)
  const matCastIron = track(
    new THREE.MeshStandardMaterial({
      color: 0x222933,
      roughness: 0.72,
      metalness: 0.62,
      bumpMap: hammertoneTex,
      bumpScale: 0.008,
    })
  );
  const matChromeSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.14,
      metalness: 0.96,
      roughnessMap: brushedSteelTex,
    })
  );
  const matAnodizedBlue = track(
    new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.34, metalness: 0.76 })
  );
  const matAnodizedSlate = track(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.68 })
  );
  const matBrass = track(
    new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.22, metalness: 0.92 })
  );
  const matCopper = track(
    new THREE.MeshStandardMaterial({ color: 0xcd7f4e, roughness: 0.24, metalness: 0.9 })
  );
  const matCrimson = track(
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32, metalness: 0.22 })
  );
  const matOak = track(
    new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.78, metalness: 0.04 })
  );
  const matRubber = track(
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.92, metalness: 0.02 })
  );
  const matWhitePtfe = track(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.26, metalness: 0.04 })
  );

  // Optical borosilicate glass material (Software WebGL safe)
  const matGlass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xeaf6ff,
      roughness: 0.05,
      metalness: 0.02,
      transmission: isSoftwareGl ? 0 : 0.86,
      ior: 1.48,
      thickness: 0.32,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 0.92,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const matAmberGlass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xb45309,
      roughness: 0.08,
      metalness: 0.04,
      transmission: isSoftwareGl ? 0 : 0.52,
      ior: 1.5,
      thickness: 0.28,
      clearcoat: 1.0,
      transparent: true,
      opacity: isSoftwareGl ? 0.72 : 0.94,
    })
  );

  // =========================================================================
  // 1. ARCHITECTURAL LAB ROOM, FLOOR, WORKBENCH, CABINETS & REAGENT SHELF
  // =========================================================================
  const floorShadowTex = track(createRadialShadowTexture());
  const contactShadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(10.2, 5.6)),
    track(
      new THREE.MeshBasicMaterial({
        map: floorShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.62,
      })
    )
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.008, 0);
  root.add(contactShadow);

  const labFloor = new THREE.Mesh(
    track(new THREE.CircleGeometry(20, 64)),
    track(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.65, metalness: 0.14 }))
  );
  labFloor.rotation.x = -Math.PI / 2;
  labFloor.receiveShadow = !isSoftwareGl;
  root.add(labFloor);

  const benchY = 0.84;
  const benchTex = track(createBenchGridTexture(renderer));
  const benchGroup = new THREE.Group();

  // Expanded 8.4m x 3.05m phenolic slate slab + beveled steel edge trim
  const slabMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.4, 0.095, 3.05)),
    track(new THREE.MeshStandardMaterial({ map: benchTex, roughness: 0.36, metalness: 0.16 }))
  );
  slabMesh.position.set(0, benchY - 0.0475, 0);
  slabMesh.receiveShadow = !isSoftwareGl;
  slabMesh.castShadow = !isSoftwareGl;
  benchGroup.add(slabMesh);

  // Front/Back/Side brushed aluminum bezel trims
  const trimFront = new THREE.Mesh(track(new THREE.BoxGeometry(8.46, 0.104, 0.036)), matChromeSteel);
  trimFront.position.set(0, benchY - 0.048, 1.53);
  const trimBack = trimFront.clone();
  trimBack.position.z = -1.53;
  const trimLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.104, 3.09)), matChromeSteel);
  trimLeft.position.set(-4.215, benchY - 0.048, 0);
  const trimRight = trimLeft.clone();
  trimRight.position.x = 4.215;
  benchGroup.add(trimFront, trimBack, trimLeft, trimRight);

  // Under-bench oak drawer cabinets (left & right pedestals) with aluminum handles
  [-2.65, 2.65].forEach((cx) => {
    const cab = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, benchY - 0.16, 1.95)), matAnodizedSlate);
    cab.position.set(cx, (benchY - 0.16) / 2 + 0.06, -0.05);
    cab.castShadow = !isSoftwareGl;
    cab.receiveShadow = !isSoftwareGl;
    benchGroup.add(cab);

    [0.22, 0.42, 0.62].forEach((dy) => {
      const face = new THREE.Mesh(track(new THREE.BoxGeometry(1.62, 0.165, 0.03)), matOak);
      face.position.set(cx, dy, 0.935);
      const handle = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.018, 0.035)), matChromeSteel);
      handle.position.set(cx, dy + 0.01, 0.965);
      benchGroup.add(face, handle);
    });
  });

  // Heavy grounded steel frame legs + leveling brass feet
  const legGeo = track(new THREE.CylinderGeometry(0.054, 0.048, benchY - 0.09, 18));
  const footGeo = track(new THREE.CylinderGeometry(0.078, 0.085, 0.042, 18));
  [
    [-3.88, -1.28],
    [3.88, -1.28],
    [-3.88, 1.28],
    [3.88, 1.28],
    [0, -1.28],
    [0, 1.28],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, matCastIron);
    leg.position.set(lx, (benchY - 0.09) / 2, lz);
    leg.castShadow = !isSoftwareGl;
    const foot = new THREE.Mesh(footGeo, matBrass);
    foot.position.set(lx, 0.021, lz);
    benchGroup.add(leg, foot);
  });

  // Rear Backsplash + Expanded Reagent Shelf (6.8m wide) with LED light bar
  const backsplash = new THREE.Mesh(track(new THREE.BoxGeometry(8.4, 0.24, 0.05)), matCastIron);
  backsplash.position.set(0, benchY + 0.12, -1.49);
  benchGroup.add(backsplash);

  const shelfBoard = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 0.042, 0.44)), matOak);
  shelfBoard.position.set(0, benchY + 1.02, -1.24);
  shelfBoard.castShadow = !isSoftwareGl;
  shelfBoard.receiveShadow = !isSoftwareGl;
  benchGroup.add(shelfBoard);

  const shelfLedMat = track(new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
  const shelfLed = new THREE.Mesh(track(new THREE.BoxGeometry(6.4, 0.012, 0.04)), shelfLedMat);
  shelfLed.position.set(0, benchY + 0.995, -1.14);
  benchGroup.add(shelfLed);

  [-3.15, -1.05, 1.05, 3.15].forEach((bx) => {
    const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 1.06, 0.06)), matCastIron);
    pillar.position.set(bx, benchY + 0.53, -1.43);
    const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.036, 0.38)), matChromeSteel);
    arm.position.set(bx, benchY + 0.99, -1.25);
    benchGroup.add(pillar, arm);
  });

  const shelfRail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.008, 6.76, 12)), matBrass);
  shelfRail.rotation.z = Math.PI / 2;
  shelfRail.position.set(0, benchY + 1.12, -1.03);
  benchGroup.add(shelfRail);

  // 8 Detailed Reagent Bottles on Elevated Shelf (individually grabbable & pourable!)
  const bottles = [
    { id: 'bottle-h2o', x: -2.6, formula: 'H₂O', sub: 'DISTILLED', color: 0xbae6fd, capHex: 0x2563eb, amber: false, fill: 0.78, sym: 'Na', names: { ru: 'Бутыль H₂O (дист. вода)', mn: 'H₂O сав (нэрмэл ус)', en: 'Bottle H₂O (Distilled)' } },
    { id: 'bottle-hcl', x: -1.86, formula: 'HCl', sub: '1.0 M ACID', color: 0xfef3c7, capHex: 0xdc2626, amber: true, fill: 0.65, sym: 'Mg', names: { ru: 'Склянка HCl (1.0 М)', mn: 'HCl шил (1.0 М)', en: 'Bottle HCl (1.0 M Acid)' } },
    { id: 'bottle-h2so4', x: -1.12, formula: 'H₂SO₄', sub: '2.0 M CONC', color: 0xfde68a, capHex: 0xb91c1c, amber: true, fill: 0.74, sym: 'Zn', names: { ru: 'Склянка H₂SO₄ (2.0 М)', mn: 'H₂SO₄ шил (2.0 М)', en: 'Bottle H₂SO₄ (2.0 M)' } },
    { id: 'bottle-naoh', x: -0.38, formula: 'NaOH', sub: '1.0 M BASE', color: 0xe2e8f0, capHex: 0x7c3aed, amber: false, fill: 0.72, sym: 'Al', names: { ru: 'Склянка NaOH (1.0 М)', mn: 'NaOH шил (1.0 М)', en: 'Bottle NaOH (1.0 M Base)' } },
    { id: 'bottle-cuso4', x: 0.38, formula: 'CuSO₄', sub: '0.5 M AQ', color: 0x0284c7, capHex: 0x0ea5e9, amber: false, fill: 0.84, sym: 'Fe', names: { ru: 'Склянка CuSO₄ (0.5 М)', mn: 'CuSO₄ шил (0.5 М)', en: 'Bottle CuSO₄ (0.5 M)' } },
    { id: 'bottle-kmno4', x: 1.12, formula: 'KMnO₄', sub: '0.1 M OXID', color: 0x9333ea, capHex: 0x6b21a8, amber: true, fill: 0.62, sym: 'Mn', names: { ru: 'Склянка KMnO₄ (окисл.)', mn: 'KMnO₄ шил (исэлд.)', en: 'Bottle KMnO₄ (Oxidizer)' } },
    { id: 'bottle-nh3', x: 1.86, formula: 'NH₃', sub: '25% SOLN', color: 0xf1f5f9, capHex: 0x10b981, amber: true, fill: 0.58, sym: 'Cu', names: { ru: 'Склянка NH₃ (25%)', mn: 'NH₃ шил (25%)', en: 'Bottle NH₃ (25% Soln)' } },
    { id: 'bottle-agno3', x: 2.6, formula: 'AgNO₃', sub: '0.1 M SALT', color: 0xe2e8f0, capHex: 0x0f172a, amber: true, fill: 0.52, sym: 'Ag', names: { ru: 'Склянка AgNO₃ (0.1 М)', mn: 'AgNO₃ шил (0.1 М)', en: 'Bottle AgNO₃ (0.1 M)' } },
  ];
  const bottleProfile = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.092, 0),
    new THREE.Vector2(0.096, 0.014),
    new THREE.Vector2(0.096, 0.22),
    new THREE.Vector2(0.042, 0.31),
    new THREE.Vector2(0.042, 0.365),
    new THREE.Vector2(0.05, 0.372),
  ];
  const bottleGeo = track(new THREE.LatheGeometry(bottleProfile, 28));
  bottles.forEach((b) => {
    const bg = new THREE.Group();
    bg.position.set(b.x, benchY + 1.041, -1.23);

    const body = new THREE.Mesh(bottleGeo, b.amber ? matAmberGlass : matGlass);
    body.castShadow = !isSoftwareGl;
    body.renderOrder = 4;
    bg.add(body);

    const liqH = 0.2 * b.fill;
    const liq = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.084, 0.086, liqH, 22)),
      track(
        new THREE.MeshPhysicalMaterial({
          color: b.color,
          roughness: 0.12,
          transparent: true,
          opacity: b.amber ? 0.55 : 0.82,
        })
      )
    );
    liq.position.y = 0.012 + liqH / 2;
    liq.renderOrder = 2;
    bg.add(liq);

    const capMat = track(new THREE.MeshStandardMaterial({ color: b.capHex, roughness: 0.48, metalness: 0.1 }));
    const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.048, 0.048, 0.052, 20)), capMat);
    cap.position.y = 0.382;
    bg.add(cap);

    const lblTex = track(
      createBottleLabelTexture(renderer, b.formula, b.sub, `#${b.capHex.toString(16).padStart(6, '0')}`)
    );
    const lbl = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.098, 0.098, 0.14, 24, 1, true, -0.95, 1.9)),
      track(new THREE.MeshStandardMaterial({ map: lblTex, roughness: 0.85, metalness: 0.0 }))
    );
    lbl.position.y = 0.125;
    lbl.renderOrder = 5;
    bg.add(lbl);

    benchGroup.add(bg);
    registerGrabbable(b.id, bg, 'reagent', b.names, 0.11, b.sym);
  });

  root.add(benchGroup);

  // =========================================================================
  // 2. ZONE A (LEFT): PRECISION PHYSICS RIG
  //    Springs, Dynamometer, Pendulum, Analytical Balance & Slotted Masses
  // =========================================================================
  const physGroup = new THREE.Group();
  physGroup.position.set(-1.38, benchY, 0.02);

  // Heavy chamfered cast-iron retort base
  const standBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.78, 0.046, 0.78)), matCastIron);
  standBase.position.set(0, 0.023, -0.2);
  standBase.castShadow = !isSoftwareGl;
  standBase.receiveShadow = !isSoftwareGl;
  physGroup.add(standBase);

  // 4 Brass leveling feet under retort base
  [
    [-0.82, -0.52],
    [0.82, -0.52],
    [-0.82, 0.12],
    [0.82, 0.12],
  ].forEach(([fx, fz]) => {
    const bf = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.036, 0.02, 14)), matBrass);
    bf.position.set(fx, 0.01, fz);
    physGroup.add(bf);
  });

  // Twin vertical chrome columns + brass finial caps
  const postGeo = track(new THREE.CylinderGeometry(0.022, 0.024, 1.58, 18));
  [-0.72, 0.72].forEach((px) => {
    const post = new THREE.Mesh(postGeo, matChromeSteel);
    post.position.set(px, 0.81, -0.22);
    post.castShadow = !isSoftwareGl;
    const collar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.042, 0.048, 0.04, 18)), matBrass);
    collar.position.set(px, 0.06, -0.22);
    const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.03, 14, 14)), matBrass);
    finial.position.set(px, 1.61, -0.22);
    physGroup.add(post, collar, finial);
  });

  // Overhead horizontal rail + twin anodized bosshead clamps + brass thumbscrews
  const topBeam = new THREE.Mesh(track(new THREE.BoxGeometry(1.56, 0.048, 0.064)), matCastIron);
  topBeam.position.set(0, 1.52, -0.02);
  topBeam.castShadow = !isSoftwareGl;
  physGroup.add(topBeam);

  [-0.72, 0.72].forEach((px) => {
    const clamp = new THREE.Mesh(track(new THREE.BoxGeometry(0.082, 0.092, 0.28)), matAnodizedBlue);
    clamp.position.set(px, 1.52, -0.12);
    const thumbScrew = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.055, 14)), matBrass);
    thumbScrew.rotation.z = Math.PI / 2;
    thumbScrew.position.set(px + (px < 0 ? -0.06 : 0.06), 1.52, -0.22);
    physGroup.add(clamp, thumbScrew);
  });

  // --- Primary Precision Tubular Dynamometer (x = -0.34) ---
  const dynoTopY = 1.48;
  const dynoGroup = new THREE.Group();
  dynoGroup.position.set(-0.34, dynoTopY, 0.05);

  const topRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.034, 0.008, 12, 26)), matBrass);
  topRing.position.y = 0.016;
  const topNut = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.022, 6)), matBrass);
  topNut.position.y = -0.005;
  const topCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.056, 0.052, 26)), matAnodizedBlue);
  topCap.position.y = -0.036;
  dynoGroup.add(topRing, topNut, topCap);

  // Dual N | g Scale Plate inside cylinder
  const newtonTex = track(createNewtonScaleTexture(renderer));
  const scalePlate = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.096, 0.43)),
    track(new THREE.MeshBasicMaterial({ map: newtonTex, transparent: true, side: THREE.DoubleSide }))
  );
  scalePlate.position.set(0, -0.275, 0.026);
  scalePlate.renderOrder = 2;
  dynoGroup.add(scalePlate);

  // Borosilicate sleeve + top/bottom chrome trim rings
  const dynoSleeve = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.057, 0.057, 0.46, 28, 1, true)),
    matGlass
  );
  dynoSleeve.position.y = -0.275;
  dynoSleeve.renderOrder = 4;
  dynoGroup.add(dynoSleeve);

  const bottomCollar = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.06, 0.048, 0.036, 26)),
    matAnodizedBlue
  );
  bottomCollar.position.y = -0.52;
  dynoGroup.add(bottomCollar);

  // Precision Internal Helical Spring
  const dynoSpringGeo = track(createHelixSpringGeometry(15, 0.025, 0.0044, 0.28));
  const dynamometerSpring = new THREE.Mesh(dynoSpringGeo, matChromeSteel);
  dynamometerSpring.position.set(0, -0.06, -0.008);
  dynamometerSpring.castShadow = !isSoftwareGl;
  dynoGroup.add(dynamometerSpring);

  // Crimson floating collar + dual pointer
  const dynamometerNeedleGroup = new THREE.Group();
  dynamometerNeedleGroup.position.set(0, -0.34, 0);
  const pistonDisc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.046, 0.046, 0.018, 22)), matCrimson);
  const needlePointer = new THREE.Mesh(track(new THREE.BoxGeometry(0.088, 0.01, 0.018)), matCrimson);
  needlePointer.position.set(-0.015, 0, 0.046);
  dynamometerNeedleGroup.add(pistonDisc, needlePointer);
  dynoGroup.add(dynamometerNeedleGroup);

  // Hook & Machined Slotted Brass Mass Stack
  const dynamometerHookGroup = new THREE.Group();
  dynamometerHookGroup.position.set(0, -0.56, 0);

  const pullRod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0075, 0.0075, 0.25, 12)), matChromeSteel);
  pullRod.position.y = 0.125;
  const lowerHook = new THREE.Mesh(track(new THREE.TorusGeometry(0.024, 0.0055, 10, 20, Math.PI * 1.45)), matBrass);
  lowerHook.rotation.z = Math.PI * 0.72;
  lowerHook.position.y = -0.01;
  dynamometerHookGroup.add(pullRod, lowerHook);

  const primaryWeightGroup = new THREE.Group();
  primaryWeightGroup.position.y = -0.04;

  // Stacked interlocking brass disc silhouette
  const weightProfile = [
    new THREE.Vector2(0, -0.155),
    new THREE.Vector2(0.084, -0.155),
    new THREE.Vector2(0.088, -0.145),
    new THREE.Vector2(0.088, -0.105),
    new THREE.Vector2(0.076, -0.098),
    new THREE.Vector2(0.086, -0.09),
    new THREE.Vector2(0.086, -0.052),
    new THREE.Vector2(0.074, -0.046),
    new THREE.Vector2(0.082, -0.038),
    new THREE.Vector2(0.082, -0.012),
    new THREE.Vector2(0.068, -0.004),
    new THREE.Vector2(0.024, -0.004),
    new THREE.Vector2(0.024, 0.018),
    new THREE.Vector2(0, 0.018),
  ];
  const primaryWeightBody = new THREE.Mesh(track(new THREE.LatheGeometry(weightProfile, 32)), matBrass);
  primaryWeightBody.castShadow = !isSoftwareGl;
  primaryWeightBody.receiveShadow = !isSoftwareGl;
  primaryWeightBody.userData.isInteractiveWeight = true;

  const weightRim1 = new THREE.Mesh(track(new THREE.TorusGeometry(0.085, 0.005, 10, 28)), matChromeSteel);
  weightRim1.rotation.x = Math.PI / 2;
  weightRim1.position.y = -0.125;
  const weightRim2 = weightRim1.clone();
  weightRim2.position.y = -0.07;
  const weightTopLoop = new THREE.Mesh(track(new THREE.TorusGeometry(0.02, 0.005, 10, 20)), matBrass);
  weightTopLoop.position.y = 0.026;
  primaryWeightGroup.add(primaryWeightBody, weightRim1, weightRim2, weightTopLoop);
  dynamometerHookGroup.add(primaryWeightGroup);

  // Real stacked brass calibration weights (50 / 100 / 250 / 500 g) hung on the hook
  const hookStackedWeights: Record<number, THREE.Group> = {};
  [
    { g: 50, r: 0.032, h: 0.036 },
    { g: 100, r: 0.044, h: 0.044 },
    { g: 250, r: 0.058, h: 0.056 },
    { g: 500, r: 0.072, h: 0.068 },
  ].forEach((spec) => {
    const grp = new THREE.Group();
    const disc = new THREE.Mesh(track(new THREE.CylinderGeometry(spec.r, spec.r * 1.04, spec.h, 24)), matBrass);
    disc.position.y = -spec.h / 2;
    disc.castShadow = !isSoftwareGl;
    disc.receiveShadow = !isSoftwareGl;
    const collar = new THREE.Mesh(track(new THREE.TorusGeometry(spec.r * 1.01, 0.0042, 8, 24)), matChromeSteel);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -spec.h / 2;
    const loop = new THREE.Mesh(track(new THREE.TorusGeometry(0.014, 0.0038, 8, 16)), matBrass);
    loop.position.y = 0.008;
    grp.add(disc, collar, loop);
    grp.userData.calWeightG = spec.g;
    grp.visible = false;
    dynamometerHookGroup.add(grp);
    hookStackedWeights[spec.g] = grp;
  });

  const gravityArrow = createForceArrow(0x10b981);
  gravityArrow.rotation.z = Math.PI;
  gravityArrow.position.set(-0.145, -0.05, 0);
  const elasticArrow = createForceArrow(0x3b82f6);
  elasticArrow.position.set(0.145, -0.13, 0);
  dynamometerHookGroup.add(gravityArrow, elasticArrow);

  dynoGroup.add(dynamometerHookGroup);
  physGroup.add(dynoGroup);

  // --- Secondary Copper Spring + Millimeter Scale Ruler (x = +0.16) ---
  const secGroup = new THREE.Group();
  secGroup.position.set(0.16, dynoTopY, 0.05);

  const secClamp = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.068, 0.095)), matAnodizedBlue);
  secClamp.position.set(0, 0.04, -0.04);
  const secTopHook = new THREE.Mesh(track(new THREE.TorusGeometry(0.026, 0.006, 10, 20)), matChromeSteel);
  secTopHook.position.y = 0.01;
  secGroup.add(secClamp, secTopHook);

  const secSpringGeo = track(createHelixSpringGeometry(14, 0.036, 0.0056, 0.36));
  const secondarySpringMesh = new THREE.Mesh(secSpringGeo, matCopper);
  secondarySpringMesh.position.y = -0.016;
  secondarySpringMesh.castShadow = !isSoftwareGl;
  secGroup.add(secondarySpringMesh);

  const secondaryWeightGroup = new THREE.Group();
  secondaryWeightGroup.position.y = -0.39;
  const secWeight = new THREE.Mesh(track(new THREE.CylinderGeometry(0.064, 0.064, 0.115, 26)), matChromeSteel);
  secWeight.position.y = -0.068;
  secWeight.castShadow = !isSoftwareGl;
  const secBand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.066, 0.066, 0.024, 26)), matAnodizedBlue);
  secBand.position.y = -0.068;
  const secLoop = new THREE.Mesh(track(new THREE.TorusGeometry(0.018, 0.0045, 8, 18)), matBrass);
  secondaryWeightGroup.add(secWeight, secBand, secLoop);
  secGroup.add(secondaryWeightGroup);

  const couplingBadgeGroup = new THREE.Group();
  const bridgeBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.02, 0.028)), matAnodizedBlue);
  bridgeBar.position.set(-0.25, -0.45, 0);
  couplingBadgeGroup.add(bridgeBar);
  couplingBadgeGroup.visible = false;
  secGroup.add(couplingBadgeGroup);

  const rulerTex = track(createMillimeterRulerTexture(renderer));
  const rulerPost = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.08, 0.74, 0.016)),
    track(new THREE.MeshStandardMaterial({ map: rulerTex, roughness: 0.38, metalness: 0.14 }))
  );
  rulerPost.position.set(0.15, -0.38, -0.02);
  secGroup.add(rulerPost);
  physGroup.add(secGroup);

  // --- Swinging Brass Pendulum Apparatus (Right Column x = +0.58) ---
  const pendGroup = new THREE.Group();
  pendGroup.position.set(0.58, dynoTopY, 0.02);
  const dialTex = track(createDegreeDialTexture(renderer));
  const protractorArc = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.18, 0.18, 0.012, 32, 1, false, Math.PI * 0.65, Math.PI * 0.7)),
    track(new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.3, metalness: 0.75 }))
  );
  protractorArc.rotation.z = Math.PI / 2;
  protractorArc.position.set(0, -0.06, -0.03);
  pendGroup.add(protractorArc);

  const pivotHub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 0.06, 16)), matBrass);
  pivotHub.rotation.x = Math.PI / 2;
  pendGroup.add(pivotHub);

  const pendulumArmGroup = new THREE.Group();
  const pendRod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0055, 0.0055, 0.76, 10)), matChromeSteel);
  pendRod.position.y = -0.38;
  const pendBob = new THREE.Mesh(track(new THREE.SphereGeometry(0.062, 24, 24)), matBrass);
  pendBob.scale.set(1, 0.78, 0.54);
  pendBob.position.y = -0.76;
  pendBob.castShadow = !isSoftwareGl;
  const pendTip = new THREE.Mesh(track(new THREE.ConeGeometry(0.012, 0.04, 12)), matBrass);
  pendTip.rotation.z = Math.PI;
  pendTip.position.y = -0.82;
  pendulumArmGroup.add(pendRod, pendBob, pendTip);
  pendGroup.add(pendulumArmGroup);
  physGroup.add(pendGroup);

  // --- Double-Pan Analytical Balance Scale (Front Left Bench) ---
  const balGroup = new THREE.Group();
  balGroup.position.set(-0.68, 0, 0.68);
  const balBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.046, 0.24)), matOak);
  balBase.position.y = 0.023;
  balBase.castShadow = !isSoftwareGl;
  const balPillarProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.055, 0),
    new THREE.Vector2(0.042, 0.04),
    new THREE.Vector2(0.02, 0.16),
    new THREE.Vector2(0.026, 0.31),
    new THREE.Vector2(0.018, 0.36),
    new THREE.Vector2(0, 0.36),
  ];
  const balPillar = new THREE.Mesh(track(new THREE.LatheGeometry(balPillarProfile, 22)), matBrass);
  balPillar.position.y = 0.046;
  balPillar.castShadow = !isSoftwareGl;
  const dialBack = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 20)),
    track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }))
  );
  dialBack.rotation.x = Math.PI / 2;
  dialBack.position.set(0, 0.12, 0.036);
  balGroup.add(balBase, balPillar, dialBack);

  const balanceBeamGroup = new THREE.Group();
  balanceBeamGroup.position.set(0, 0.405, 0);
  const balBeam = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.024, 0.024)), matChromeSteel);
  const balPointer = new THREE.Mesh(track(new THREE.BoxGeometry(0.008, 0.26, 0.006)), matCrimson);
  balPointer.position.set(0, -0.14, 0.022);
  balanceBeamGroup.add(balBeam, balPointer);

  const balanceLeftPanWeights: Record<number, THREE.Group> = {};
  [-0.21, 0.21].forEach((px, sideIdx) => {
    const panHanger = new THREE.Group();
    panHanger.position.set(px, -0.01, 0);
    // 3 thin suspension chains
    for (let c = 0; c < 3; c++) {
      const ang = (c / 3) * Math.PI * 2;
      const chain = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0025, 0.0025, 0.21, 6)), matBrass);
      chain.position.set(Math.cos(ang) * 0.04, -0.1, Math.sin(ang) * 0.04);
      chain.rotation.z = -Math.cos(ang) * 0.34;
      chain.rotation.x = Math.sin(ang) * 0.34;
      panHanger.add(chain);
    }
    const panDish = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.075, 0.056, 0.016, 22)),
      matBrass
    );
    panDish.position.y = -0.205;
    panHanger.add(panDish);
    if (sideIdx === 0) {
      // Dynamic calibration weights on left pan (shown when moved onto balance)
      [
        { g: 50, x: -0.032, z: 0.018, r: 0.014, h: 0.024 },
        { g: 100, x: 0.002, z: 0.022, r: 0.018, h: 0.032 },
        { g: 250, x: 0.026, z: -0.014, r: 0.022, h: 0.04 },
        { g: 500, x: -0.016, z: -0.018, r: 0.027, h: 0.05 },
      ].forEach((spec) => {
        const bw = new THREE.Group();
        bw.position.set(spec.x, -0.197, spec.z);
        const c = new THREE.Mesh(track(new THREE.CylinderGeometry(spec.r, spec.r * 1.04, spec.h, 16)), matBrass);
        c.position.y = spec.h / 2;
        const k = new THREE.Mesh(track(new THREE.CylinderGeometry(0.006, 0.005, 0.011, 10)), matBrass);
        k.position.y = spec.h + 0.0055;
        bw.add(c, k);
        bw.visible = false;
        panHanger.add(bw);
        balanceLeftPanWeights[spec.g] = bw;
      });
    } else {
      // Sample crystal block on right pan
      const sample = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.028, 0)), matCopper);
      sample.position.y = -0.176;
      panHanger.add(sample);
    }
    balanceBeamGroup.add(panHanger);
  });
  balGroup.add(balanceBeamGroup);
  physGroup.add(balGroup);
  registerGrabbable('balance-scale', balGroup, 'physics', {
    ru: 'Аналитические весы',
    mn: 'Аналитик жин',
    en: 'Analytical Balance Scale',
  });

  // --- Oak Calibration Mass Rack (Front Center-Left) + 4 Individual Brass Weights ---
  const trayGroup = new THREE.Group();
  trayGroup.position.set(0.18, 0, 0.72);
  const oakTray = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.045, 0.24)), matOak);
  oakTray.position.y = 0.0225;
  oakTray.castShadow = !isSoftwareGl;
  trayGroup.add(oakTray);

  const calWeightMeshes: Record<number, THREE.Group> = {};
  [
    { g: 50, id: 'cal-weight-50g', x: -0.22, r: 0.028, h: 0.048, label: { ru: 'Эталонная гиря 50 г', mn: '50 г жишиг туухай', en: '50 g Brass Weight' } },
    { g: 100, id: 'cal-weight-100g', x: -0.075, r: 0.036, h: 0.064, label: { ru: 'Эталонная гиря 100 г', mn: '100 г жишиг туухай', en: '100 g Brass Weight' } },
    { g: 250, id: 'cal-weight-250g', x: 0.08, r: 0.044, h: 0.082, label: { ru: 'Эталонная гиря 250 г', mn: '250 г жишиг туухай', en: '250 g Brass Weight' } },
    { g: 500, id: 'cal-weight-500g', x: 0.24, r: 0.054, h: 0.104, label: { ru: 'Эталонная гиря 500 г', mn: '500 г жишиг туухай', en: '500 g Brass Weight' } },
  ].forEach((w) => {
    const pocket = new THREE.Mesh(track(new THREE.CylinderGeometry(w.r + 0.008, w.r + 0.008, 0.006, 18)), matCastIron);
    pocket.position.set(w.x, 0.046, 0);
    trayGroup.add(pocket);

    const wUnit = new THREE.Group();
    wUnit.position.set(w.x, 0.046, 0);
    const cyl = new THREE.Mesh(track(new THREE.CylinderGeometry(w.r, w.r * 1.04, w.h, 24)), matBrass);
    cyl.position.y = w.h / 2;
    cyl.castShadow = !isSoftwareGl;
    const knob = new THREE.Mesh(track(new THREE.CylinderGeometry(0.013, 0.01, 0.022, 14)), matBrass);
    knob.position.y = w.h + 0.011;
    wUnit.add(cyl, knob);
    trayGroup.add(wUnit);
    calWeightMeshes[w.g] = wUnit;
    registerGrabbable(w.id, wUnit, 'physics', w.label, 0.075);
  });
  physGroup.add(trayGroup);
  registerGrabbable('oak-weight-tray', trayGroup, 'physics', {
    ru: 'Дубовая подставка гирь',
    mn: 'Туухайн царс тавиур',
    en: 'Oak Calibration Mass Tray',
  });

  root.add(physGroup);
  registerGrabbable('physics-gantry', physGroup, 'physics', {
    ru: 'Стойка с динамометром и маятником',
    mn: 'Динамометр ба дүүжингийн тавиур',
    en: 'Dynamometer & Pendulum Rig',
  }, 0.12);

  // =========================================================================
  // 3. ZONE B (RIGHT): ANALYTICAL & SYNTHETIC CHEMISTRY RIG
  //    Stirrer/Hotplate LCD, Erlenmeyer + Vortex + Reaction FX, Burette,
  //    Bunsen Burner + Tripod + Round Flask + Liebig Condenser, pH Meter,
  //    Measuring Cylinder, Beaker, 6-Tube Rack
  // =========================================================================
  const chemGroup = new THREE.Group();
  chemGroup.position.set(1.26, benchY, 0.02);

  // --- Digital Magnetic Stirrer / Ceramic Hotplate (Center-Left of Chem Zone) ---
  const stirrerGroup = new THREE.Group();
  stirrerGroup.position.set(-0.34, 0, 0.04);

  const stirrerChassis = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.11, 0.58)), matCastIron);
  stirrerChassis.position.y = 0.055;
  stirrerChassis.castShadow = !isSoftwareGl;
  stirrerChassis.receiveShadow = !isSoftwareGl;
  stirrerGroup.add(stirrerChassis);

  // Beveled front sloped console panel
  const stirrerPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.088, 0.045)), matAnodizedSlate);
  stirrerPanel.position.set(0, 0.052, 0.285);
  stirrerPanel.rotation.x = -0.2;
  stirrerGroup.add(stirrerPanel);

  // Live Hotplate LCD Canvas
  const hotplateLcdCanvas = document.createElement('canvas');
  hotplateLcdCanvas.width = 256;
  hotplateLcdCanvas.height = 80;
  const hotplateLcdCtx = hotplateLcdCanvas.getContext('2d');
  const hotplateLcdTex = track(new THREE.CanvasTexture(hotplateLcdCanvas));
  hotplateLcdTex.colorSpace = THREE.SRGBColorSpace;
  const updateHotplateLcd = (tempC: number, rpm: number) => {
    if (!hotplateLcdCtx) return;
    hotplateLcdCtx.fillStyle = '#082f49';
    hotplateLcdCtx.fillRect(0, 0, 256, 80);
    hotplateLcdCtx.strokeStyle = '#0284c7';
    hotplateLcdCtx.lineWidth = 4;
    hotplateLcdCtx.strokeRect(2, 2, 252, 76);
    hotplateLcdCtx.fillStyle = tempC > 55 ? '#fbbf24' : '#38bdf8';
    hotplateLcdCtx.font = 'bold 30px monospace';
    hotplateLcdCtx.fillText(`${tempC.toFixed(0)}°C`, 18, 50);
    hotplateLcdCtx.fillStyle = '#4ade80';
    hotplateLcdCtx.font = 'bold 22px monospace';
    hotplateLcdCtx.fillText(`${rpm} RPM`, 124, 48);
    hotplateLcdTex.needsUpdate = true;
  };
  updateHotplateLcd(25, 420);

  const hotplateLcdMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.24, 0.068)),
    track(new THREE.MeshBasicMaterial({ map: hotplateLcdTex }))
  );
  hotplateLcdMesh.position.set(0, 0.058, 0.312);
  hotplateLcdMesh.rotation.x = -0.2;
  stirrerGroup.add(hotplateLcdMesh);

  // Ceramic top heating plate + concentric glowing element coil ring
  const hotplateTopMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xff4d12,
      emissiveIntensity: 0,
      roughness: 0.2,
      metalness: 0.08,
    })
  );
  const ceramicPlate = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.215, 0.22, 0.018, 36)),
    hotplateTopMat
  );
  ceramicPlate.position.set(0, 0.118, -0.02);
  ceramicPlate.receiveShadow = !isSoftwareGl;
  stirrerGroup.add(ceramicPlate);

  const hotplateCoilMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0xff3b00,
      emissiveIntensity: 0,
      roughness: 0.5,
    })
  );
  const coilRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.125, 0.006, 8, 32)), hotplateCoilMat);
  coilRing.rotation.x = Math.PI / 2;
  coilRing.position.set(0, 0.128, -0.02);
  stirrerGroup.add(coilRing);

  const hotplateLedMat = track(
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.9 })
  );
  const ledStrip = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.012, 0.01)), hotplateLedMat);
  ledStrip.position.set(0, 0.095, 0.304);
  stirrerGroup.add(ledStrip);

  [-0.19, 0.19].forEach((kx) => {
    const knob = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.034, 0.032, 20)), matAnodizedBlue);
    knob.rotation.x = Math.PI / 2 - 0.2;
    knob.position.set(kx, 0.052, 0.312);
    const tick = new THREE.Mesh(track(new THREE.BoxGeometry(0.006, 0.024, 0.006)), matWhitePtfe);
    tick.position.set(kx, 0.068, 0.33);
    stirrerGroup.add(knob, tick);
  });

  // --- Erlenmeyer Conical Flask 250 mL (Independently Grabbable!) ---
  const erlenBaseY = 0.128;
  const erlenFlaskGroup = new THREE.Group();
  erlenFlaskGroup.position.set(0, erlenBaseY, -0.02);

  const erlenProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.168, 0.0),
    new THREE.Vector2(0.178, 0.026),
    new THREE.Vector2(0.058, 0.275),
    new THREE.Vector2(0.054, 0.39),
    new THREE.Vector2(0.068, 0.405),
    new THREE.Vector2(0.06, 0.412),
  ];
  const erlenOuter = new THREE.Mesh(track(new THREE.LatheGeometry(erlenProfile, 40)), matGlass);
  erlenOuter.renderOrder = 4;
  erlenFlaskGroup.add(erlenOuter);

  const erlenMarksTex = track(createFlaskGradTexture(renderer, ['50 ml', '100 ml', '150 ml', '250 ml']));
  const erlenMarks = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.106, 0.152, 0.17, 28, 1, true)),
    track(new THREE.MeshBasicMaterial({ map: erlenMarksTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }))
  );
  erlenMarks.position.set(0, 0.11, 0);
  erlenMarks.renderOrder = 5;
  erlenFlaskGroup.add(erlenMarks);

  const erlenmeyerLiquidMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.15,
      roughness: 0.1,
      metalness: 0.02,
      transparent: true,
      opacity: 0.85,
      clearcoat: 0.75,
    })
  );
  const erlenmeyerLiquid = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.102, 0.165, 0.185, 36)),
    erlenmeyerLiquidMat
  );
  erlenmeyerLiquid.position.set(0, 0.092, 0);
  erlenmeyerLiquid.renderOrder = 2;
  erlenFlaskGroup.add(erlenmeyerLiquid);

  const erlenmeyerMeniscus = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.102, 0.0045, 10, 36)),
    erlenmeyerLiquidMat
  );
  erlenmeyerMeniscus.rotation.x = Math.PI / 2;
  erlenmeyerMeniscus.position.set(0, 0.184, 0);
  erlenFlaskGroup.add(erlenmeyerMeniscus);

  // Inner spinning vortex depression cone
  const erlenmeyerVortexMesh = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.052, 0.075, 24, 1, true)),
    track(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }))
  );
  erlenmeyerVortexMesh.rotation.x = Math.PI;
  erlenmeyerVortexMesh.position.set(0, 0.145, 0);
  erlenFlaskGroup.add(erlenmeyerVortexMesh);

  // PTFE Magnetic Stir Bar
  const stirBarMesh = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.015, 0.074, 8, 16)), matWhitePtfe);
  stirBarMesh.rotation.z = Math.PI / 2;
  stirBarMesh.position.set(0, 0.018, 0);
  stirBarMesh.renderOrder = 1;
  erlenFlaskGroup.add(stirBarMesh);

  // Element-Drop Interactive FX (Chunk, Splash Ring, Reaction Flame, Precipitate)
  const droppedSampleMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.25, metalness: 0.85, emissive: 0x000000 })
  );
  const droppedSampleMesh = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.032, 0)), droppedSampleMat);
  droppedSampleMesh.position.set(0, 0.77, 0);
  droppedSampleMesh.visible = false;
  droppedSampleMesh.userData.ignoreGrab = true;
  erlenFlaskGroup.add(droppedSampleMesh);

  const splashRingMat = track(
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })
  );
  const splashRingMesh = new THREE.Mesh(track(new THREE.RingGeometry(0.02, 0.045, 28)), splashRingMat);
  splashRingMesh.rotation.x = -Math.PI / 2;
  splashRingMesh.position.set(0, 0.19, 0);
  splashRingMesh.visible = false;
  splashRingMesh.userData.ignoreGrab = true;
  erlenFlaskGroup.add(splashRingMesh);

  const reactionFlameGroup = new THREE.Group();
  reactionFlameGroup.position.set(0, 0.2, 0);
  const reactionFlameOuterMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const reactionFlameInnerMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const rfOuter = new THREE.Mesh(track(new THREE.ConeGeometry(0.068, 0.28, 18)), reactionFlameOuterMat);
  rfOuter.position.y = 0.14;
  rfOuter.userData.ignoreGrab = true;
  const rfInner = new THREE.Mesh(track(new THREE.ConeGeometry(0.032, 0.15, 14)), reactionFlameInnerMat);
  rfInner.position.y = 0.08;
  rfInner.userData.ignoreGrab = true;
  reactionFlameGroup.add(rfOuter, rfInner);
  reactionFlameGroup.visible = false;
  erlenFlaskGroup.add(reactionFlameGroup);

  const precipitateCount = 72;
  const precipitateMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.72, metalness: 0.18 })
  );
  const precipitateInstanced = new THREE.InstancedMesh(
    track(new THREE.OctahedronGeometry(0.008, 0)),
    precipitateMat,
    precipitateCount
  );
  precipitateInstanced.frustumCulled = false;
  precipitateInstanced.visible = false;
  precipitateInstanced.userData.ignoreGrab = true;
  erlenFlaskGroup.add(precipitateInstanced);

  // --- Virtual Chemical Explosion FX Rig (Flash, Fireball, Shockwaves, Sparks, Smoke, Droplets) ---
  const explosionGroup = new THREE.Group();
  explosionGroup.position.set(0, 0.24, 0);
  explosionGroup.visible = false;
  erlenFlaskGroup.add(explosionGroup);

  const explosionFlashCoreMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const explosionFlashCore = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.11, 20, 16)),
    explosionFlashCoreMat
  );
  explosionFlashCore.renderOrder = 8;
  explosionFlashCore.userData.ignoreGrab = true;
  explosionGroup.add(explosionFlashCore);

  const explosionFireballMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const explosionFireballMesh = new THREE.Mesh(
    track(new THREE.IcosahedronGeometry(0.16, 2)),
    explosionFireballMat
  );
  explosionFireballMesh.renderOrder = 7;
  explosionFireballMesh.userData.ignoreGrab = true;
  explosionGroup.add(explosionFireballMesh);

  const explosionShockRingAMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const explosionShockRingA = new THREE.Mesh(
    track(new THREE.RingGeometry(0.11, 0.165, 36)),
    explosionShockRingAMat
  );
  explosionShockRingA.rotation.x = -Math.PI / 2;
  explosionShockRingA.userData.ignoreGrab = true;
  explosionGroup.add(explosionShockRingA);

  const explosionShockRingBMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const explosionShockRingB = new THREE.Mesh(
    track(new THREE.RingGeometry(0.09, 0.135, 32)),
    explosionShockRingBMat
  );
  explosionShockRingB.rotation.set(-Math.PI / 3, 0.45, 0.25);
  explosionShockRingB.userData.ignoreGrab = true;
  explosionGroup.add(explosionShockRingB);

  const explosionLight = new THREE.PointLight(0xffb703, 0, 5.5, 1.8);
  explosionLight.position.set(0, 0.18, 0.08);
  explosionGroup.add(explosionLight);

  const explosionSparksMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const explosionSparksInstanced = new THREE.InstancedMesh(
    track(new THREE.TetrahedronGeometry(0.017, 0)),
    explosionSparksMat,
    90
  );
  explosionSparksInstanced.frustumCulled = false;
  explosionSparksInstanced.renderOrder = 9;
  explosionSparksInstanced.userData.ignoreGrab = true;
  explosionGroup.add(explosionSparksInstanced);

  const explosionSmokeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.98,
      metalness: 0,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    })
  );
  const explosionSmokeInstanced = new THREE.InstancedMesh(
    track(new THREE.DodecahedronGeometry(0.075, 1)),
    explosionSmokeMat,
    36
  );
  explosionSmokeInstanced.frustumCulled = false;
  explosionSmokeInstanced.renderOrder = 6;
  explosionSmokeInstanced.userData.ignoreGrab = true;
  explosionGroup.add(explosionSmokeInstanced);

  const explosionDropletsMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xec4899,
      roughness: 0.18,
      metalness: 0.08,
      transparent: true,
      opacity: 0.88,
    })
  );
  const explosionDropletsInstanced = new THREE.InstancedMesh(
    track(new THREE.SphereGeometry(0.015, 8, 8)),
    explosionDropletsMat,
    48
  );
  explosionDropletsInstanced.frustumCulled = false;
  explosionDropletsInstanced.userData.ignoreGrab = true;
  explosionGroup.add(explosionDropletsInstanced);

  stirrerGroup.add(erlenFlaskGroup);
  registerGrabbable('erlenmeyer-flask', erlenFlaskGroup, 'glassware', {
    ru: 'Коническая колба Эрленмейера (250 мл)',
    mn: 'Эрленмейерийн конус колбо (250 мл)',
    en: 'Erlenmeyer Conical Flask (250 mL)',
  }, 0.09);

  // --- Graduated Burette with Cork-Lined Brass Clamp ---
  const burStandPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.021, 1.4, 18)), matChromeSteel);
  burStandPost.position.set(-0.24, 0.7, -0.26);
  burStandPost.castShadow = !isSoftwareGl;
  stirrerGroup.add(burStandPost);

  const burClampBoss = new THREE.Mesh(track(new THREE.BoxGeometry(0.065, 0.06, 0.065)), matAnodizedBlue);
  burClampBoss.position.set(-0.24, 0.98, -0.26);
  const burClampArm = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 0.022, 0.27)), matChromeSteel);
  burClampArm.position.set(-0.12, 0.98, -0.14);
  const burClampRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.033, 0.007, 10, 22)), matBrass);
  burClampRing.rotation.x = Math.PI / 2;
  burClampRing.position.set(0, 0.98, -0.02);
  stirrerGroup.add(burClampBoss, burClampArm, burClampRing);

  const buretteTube = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.026, 0.026, 0.74, 24, 1, true)),
    matGlass
  );
  buretteTube.position.set(0, 1.03, -0.02);
  buretteTube.renderOrder = 4;
  stirrerGroup.add(buretteTube);

  const buretteScaleTex = track(createFlaskGradTexture(renderer, ['40', '30', '20', '10', '0'], true));
  const buretteScale = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.0275, 0.0275, 0.58, 22, 1, true)),
    track(new THREE.MeshBasicMaterial({ map: buretteScaleTex, transparent: true, depthWrite: false }))
  );
  buretteScale.position.set(0, 1.04, -0.02);
  buretteScale.renderOrder = 5;
  stirrerGroup.add(buretteScale);

  const buretteLiquid = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.021, 0.021, 0.64, 18)),
    track(new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.14, transparent: true, opacity: 0.8 }))
  );
  buretteLiquid.position.set(0, 1.0, -0.02);
  stirrerGroup.add(buretteLiquid);

  const stopcockBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.058, 16)), matWhitePtfe);
  stopcockBody.rotation.z = Math.PI / 2;
  stopcockBody.position.set(0, 0.64, -0.02);
  const buretteValveHandle = new THREE.Mesh(track(new THREE.BoxGeometry(0.014, 0.056, 0.018)), matAnodizedBlue);
  buretteValveHandle.position.set(0.036, 0.64, -0.02);
  const buretteTip = new THREE.Mesh(track(new THREE.CylinderGeometry(0.013, 0.004, 0.08, 14)), matGlass);
  buretteTip.position.set(0, 0.585, -0.02);
  const buretteDropMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.012, 12, 12)),
    track(new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.08, transparent: true, opacity: 0.92 }))
  );
  buretteDropMesh.position.set(0, 0.54, -0.02);
  buretteDropMesh.visible = false;
  stirrerGroup.add(stopcockBody, buretteValveHandle, buretteTip, buretteDropMesh);

  chemGroup.add(stirrerGroup);
  registerGrabbable('magnetic-stirrer', stirrerGroup, 'analytical', {
    ru: 'Магнитная мешалка-плитка с бюреткой',
    mn: 'Бюретктэй соронзон хутгуур',
    en: 'Magnetic Stirrer Hotplate & Burette',
  }, 0.09);

  // --- Distillation Rig: Tripod + Bunsen Burner + Round-Bottom Flask + Liebig Condenser + Beaker ---
  const distGroup = new THREE.Group();
  distGroup.position.set(0.46, 0, -0.26);

  // Tripod Group
  const tripodGroup = new THREE.Group();
  const tripodRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.17, 0.012, 12, 28)), matCastIron);
  tripodRing.rotation.x = Math.PI / 2;
  tripodRing.position.y = 0.25;
  tripodGroup.add(tripodRing);

  const wireGauze = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.32, 0.008, 0.32)),
    track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78, metalness: 0.45 }))
  );
  wireGauze.position.y = 0.26;
  const ceramicCenter = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.095, 0.095, 0.011, 20)),
    track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.92 }))
  );
  ceramicCenter.position.y = 0.261;
  tripodGroup.add(wireGauze, ceramicCenter);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0095, 0.0095, 0.27, 10)), matCastIron);
    leg.position.set(Math.cos(a) * 0.175, 0.125, Math.sin(a) * 0.175);
    leg.rotation.z = -Math.cos(a) * 0.14;
    leg.rotation.x = Math.sin(a) * 0.14;
    tripodGroup.add(leg);
  }
  distGroup.add(tripodGroup);

  // Detailed Bunsen Burner under Tripod (Grabbable!)
  const bunsenGroup = new THREE.Group();
  const bunsenBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.056, 0.088, 0.032, 24)), matCastIron);
  bunsenBase.position.y = 0.016;
  const bunsenAirCollar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.044, 18)), matBrass);
  bunsenAirCollar.position.y = 0.05;
  const bunsenBarrel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.11, 18)), matChromeSteel);
  bunsenBarrel.position.y = 0.11;
  const gasHoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.045, 0.022, 0),
    new THREE.Vector3(-0.16, 0.014, 0.08),
    new THREE.Vector3(-0.28, 0.014, -0.05),
    new THREE.Vector3(-0.34, 0.014, -0.45),
  ]);
  const gasHose = new THREE.Mesh(track(new THREE.TubeGeometry(gasHoseCurve, 20, 0.008, 8, false)), matRubber);
  gasHose.userData.ignoreGrab = true;
  distGroup.add(gasHose);

  // Bunsen Multi-layer Flame (Blue inner + soft cyan/orange outer + warm point light)
  const bunsenFlameMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const bunsenFlameOuter = new THREE.Mesh(track(new THREE.ConeGeometry(0.028, 0.095, 16)), bunsenFlameMat);
  bunsenFlameOuter.position.y = 0.21;
  bunsenFlameOuter.userData.ignoreGrab = true;
  const bunsenFlameInner = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.013, 0.048, 12)),
    track(new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false }))
  );
  bunsenFlameInner.position.y = 0.19;
  bunsenFlameInner.userData.ignoreGrab = true;
  const bunsenPointLight = new THREE.PointLight(0x38bdf8, 0.8, 1.4, 2);
  bunsenPointLight.position.y = 0.22;
  bunsenGroup.add(bunsenBase, bunsenAirCollar, bunsenBarrel, bunsenFlameOuter, bunsenFlameInner, bunsenPointLight);
  distGroup.add(bunsenGroup);
  registerGrabbable('bunsen-burner', bunsenGroup, 'tool', {
    ru: 'Газовая горелка Бунзена',
    mn: 'Бунзений хийн шатаагч',
    en: 'Bunsen Gas Burner',
  }, 0.09);

  // Round-Bottom Boiling Flask (Grabbable!)
  const roundFlaskGroup = new THREE.Group();
  roundFlaskGroup.position.set(0, 0.265, 0);
  const roundProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.115, 0.018),
    new THREE.Vector2(0.168, 0.115),
    new THREE.Vector2(0.162, 0.215),
    new THREE.Vector2(0.052, 0.305),
    new THREE.Vector2(0.048, 0.46),
    new THREE.Vector2(0.062, 0.475),
  ];
  const roundOuter = new THREE.Mesh(track(new THREE.LatheGeometry(roundProfile, 36)), matGlass);
  roundOuter.renderOrder = 4;
  roundFlaskGroup.add(roundOuter);

  const roundFlaskLiquidMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.16,
      roughness: 0.1,
      transparent: true,
      opacity: 0.86,
    })
  );
  const roundLiquid = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.148, 28, 28, 0, Math.PI * 2, Math.PI * 0.34, Math.PI * 0.66)),
    roundFlaskLiquidMat
  );
  roundLiquid.position.y = 0.15;
  roundLiquid.renderOrder = 2;
  roundFlaskGroup.add(roundLiquid);

  // Ground-glass rubber stopper + bent distillation vapor tube
  const roundStopper = new THREE.Mesh(track(new THREE.CylinderGeometry(0.044, 0.035, 0.065, 16)), matRubber);
  roundStopper.position.y = 0.475;
  roundFlaskGroup.add(roundStopper);

  const vaporCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.475, 0),
    new THREE.Vector3(0, 0.615, 0),
    new THREE.Vector3(0.09, 0.635, 0.06),
    new THREE.Vector3(0.24, 0.555, 0.16),
  ]);
  const vaporElbow = new THREE.Mesh(track(new THREE.TubeGeometry(vaporCurve, 22, 0.014, 12, false)), matGlass);
  vaporElbow.renderOrder = 4;
  roundFlaskGroup.add(vaporElbow);
  distGroup.add(roundFlaskGroup);
  registerGrabbable('round-boiling-flask', roundFlaskGroup, 'glassware', {
    ru: 'Круглодонная перегонная колба',
    mn: 'Бөөрөнхий ёроолтой нэрэлтийн колбо',
    en: 'Round-Bottom Boiling Flask',
  }, 0.09);

  // Sloping Liebig Condenser Assembly (Grabbable!)
  const condenserGroup = new THREE.Group();
  condenserGroup.position.set(0.42, 0.66, 0.28);
  condenserGroup.rotation.order = 'YXZ';
  condenserGroup.rotation.y = -0.58;
  condenserGroup.rotation.z = -0.92;
  const outerJacket = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.036, 0.46, 20, 1, true)), matGlass);
  outerJacket.renderOrder = 4;
  const innerTube = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.58, 14, 1, true)), matGlass);
  const coolantLiq = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.03, 0.03, 0.44, 16)),
    track(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, depthWrite: false }))
  );
  const nipple1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 10)), matGlass);
  nipple1.rotation.z = Math.PI / 2;
  nipple1.position.set(0.04, 0.16, 0);
  const nipple2 = nipple1.clone();
  nipple2.position.set(0.04, -0.16, 0);
  condenserGroup.add(outerJacket, innerTube, coolantLiq, nipple1, nipple2);
  distGroup.add(condenserGroup);
  registerGrabbable('liebig-condenser', condenserGroup, 'glassware', {
    ru: 'Холодильник Либиха',
    mn: 'Либихийн хөргөгч',
    en: 'Liebig Condenser',
  }, 0.1);

  // Collection Beaker receiving clear distillate (Grabbable!)
  const collBeaker = new THREE.Group();
  collBeaker.position.set(0.62, 0, 0.41);
  const collGlass = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.088, 0.22, 24, 1, true)), matGlass);
  collGlass.position.y = 0.11;
  collGlass.renderOrder = 4;
  const collRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.091, 0.0055, 8, 24)), matGlass);
  collRim.rotation.x = Math.PI / 2;
  collRim.position.y = 0.22;
  const collLiq = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.084, 0.082, 0.095, 22)),
    track(new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, roughness: 0.08, transparent: true, opacity: 0.62 }))
  );
  collLiq.position.y = 0.052;
  collBeaker.add(collGlass, collRim, collLiq);
  distGroup.add(collBeaker);
  registerGrabbable('coll-beaker', collBeaker, 'glassware', {
    ru: 'Приёмный стакан дистиллята',
    mn: 'Нэрмэл тосох стакан',
    en: 'Distillate Collection Beaker',
  });

  const distillateDropMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.009, 10, 10)),
    track(new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85 }))
  );
  distillateDropMesh.position.set(0.61, 0.46, 0.41);
  distillateDropMesh.userData.ignoreGrab = true;
  distGroup.add(distillateDropMesh);

  chemGroup.add(distGroup);
  registerGrabbable('tripod-stand', tripodGroup, 'tool', {
    ru: 'Тренога с асбестовой сеткой',
    mn: 'Шөрмөсөн торон тулгуур',
    en: 'Tripod Stand & Wire Gauze',
  });

  // --- Digital pH Meter Console + Articulated Probe (Grabbable!) ---
  const phGroup = new THREE.Group();
  phGroup.position.set(-0.96, 0, 0.06);
  const phBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.12, 0.34)), matAnodizedSlate);
  phBox.position.y = 0.06;
  phBox.castShadow = !isSoftwareGl;
  phGroup.add(phBox);

  const phLcdCanvas = document.createElement('canvas');
  phLcdCanvas.width = 256;
  phLcdCanvas.height = 128;
  const phLcdCtx = phLcdCanvas.getContext('2d');
  const phLcdTex = track(new THREE.CanvasTexture(phLcdCanvas));
  phLcdTex.colorSpace = THREE.SRGBColorSpace;
  const updatePhLcd = (ph: number, label: string) => {
    if (!phLcdCtx) return;
    phLcdCtx.fillStyle = '#0f172a';
    phLcdCtx.fillRect(0, 0, 256, 128);
    phLcdCtx.strokeStyle = '#14b8a6';
    phLcdCtx.lineWidth = 4;
    phLcdCtx.strokeRect(2, 2, 252, 124);
    phLcdCtx.fillStyle = '#5eead4';
    phLcdCtx.font = 'bold 18px monospace';
    phLcdCtx.fillText('pH METER · BILIMORA', 18, 28);
    phLcdCtx.fillStyle = ph < 5.5 ? '#fb7185' : ph > 8.5 ? '#c084fc' : '#4ade80';
    phLcdCtx.font = 'bold 50px monospace';
    phLcdCtx.fillText(ph.toFixed(2), 18, 84);
    phLcdCtx.fillStyle = '#cbd5e1';
    phLcdCtx.font = '15px monospace';
    phLcdCtx.fillText(label.slice(0, 20), 18, 112);
    phLcdTex.needsUpdate = true;
  };
  updatePhLcd(7.0, lang === 'mn' ? 'Саармаг' : lang === 'en' ? 'Neutral' : 'Нейтральная');

  const phScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.22, 0.105)),
    track(new THREE.MeshBasicMaterial({ map: phLcdTex }))
  );
  phScreen.position.set(0, 0.095, 0.174);
  phScreen.rotation.x = -0.35;
  phGroup.add(phScreen);

  const probeArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, 0.1, -0.02),
    new THREE.Vector3(0.18, 0.56, -0.04),
    new THREE.Vector3(0.45, 0.62, -0.04),
    new THREE.Vector3(0.58, 0.49, -0.04),
  ]);
  const probeCable = new THREE.Mesh(track(new THREE.TubeGeometry(probeArmCurve, 24, 0.008, 8, false)), matRubber);
  const electrodeShaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.009, 0.009, 0.25, 12)), matGlass);
  electrodeShaft.position.set(0.58, 0.37, -0.04);
  electrodeShaft.renderOrder = 4;
  phGroup.add(probeCable, electrodeShaft);
  chemGroup.add(phGroup);
  registerGrabbable('ph-meter', phGroup, 'analytical', {
    ru: 'Цифровой pH-метр с зондом',
    mn: 'Тоон pH-метр ба датчик',
    en: 'Digital pH Meter & Probe',
  });

  // --- 100 mL Tall Graduated Measuring Cylinder (Grabbable!) ---
  const cylGroup = new THREE.Group();
  cylGroup.position.set(-0.96, 0, 0.66);
  const hexBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.08, 0.02, 6)), matAnodizedBlue);
  hexBase.position.y = 0.01;
  const cylGlass = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.036, 0.46, 24, 1, true)), matGlass);
  cylGlass.position.y = 0.25;
  cylGlass.renderOrder = 4;
  const cylRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.038, 0.0045, 8, 24)), matGlass);
  cylRim.rotation.x = Math.PI / 2;
  cylRim.position.y = 0.48;
  const cylLiq = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.031, 0.031, 0.29, 20)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x34d399, roughness: 0.12, transparent: true, opacity: 0.78 }))
  );
  cylLiq.position.y = 0.165;
  cylGroup.add(hexBase, cylGlass, cylRim, cylLiq);
  chemGroup.add(cylGroup);
  registerGrabbable('graduated-cylinder', cylGroup, 'glassware', {
    ru: 'Мерный цилиндр (100 мл)',
    mn: 'Хэмжих цилиндр (100 мл)',
    en: 'Graduated Cylinder (100 mL)',
  });

  // --- Tall 400 mL Beaker + Standalone Glass Stirring Rod ---
  const beakerGroup = new THREE.Group();
  beakerGroup.position.set(-0.56, 0, 0.68);
  const beakerGlass = new THREE.Mesh(track(new THREE.CylinderGeometry(0.118, 0.112, 0.32, 32, 1, true)), matGlass);
  beakerGlass.position.y = 0.16;
  beakerGlass.renderOrder = 4;
  const beakerRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.119, 0.007, 10, 32)), matGlass);
  beakerRim.rotation.x = Math.PI / 2;
  beakerRim.position.y = 0.32;
  const beakerLiquid = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.106, 0.104, 0.195, 28)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x60a5fa, roughness: 0.1, transparent: true, opacity: 0.72 }))
  );
  beakerLiquid.position.y = 0.1;
  const glassRodGroup = new THREE.Group();
  glassRodGroup.position.set(0.035, 0.2, 0);
  glassRodGroup.rotation.z = -0.24;
  const glassRod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.007, 0.007, 0.39, 10)), matGlass);
  glassRodGroup.add(glassRod);
  beakerGroup.add(glassRodGroup);
  registerGrabbable('glass-stir-rod', glassRodGroup, 'tool', {
    ru: 'Стеклянная палочка для помешивания',
    mn: 'Шилэн хутгах саваа',
    en: 'Glass Stirring Rod',
  });
  beakerGroup.add(beakerGlass, beakerRim, beakerLiquid);
  chemGroup.add(beakerGroup);
  registerGrabbable('beaker-400ml', beakerGroup, 'glassware', {
    ru: 'Химический стакан (400 мл)',
    mn: 'Химийн стакан (400 мл)',
    en: 'Borosilicate Beaker (400 mL)',
  });

  // --- 6-Tube Oak & Brass Test Tube Rack (Front Right) + Detachable Front Tube ---
  const rackGroup = new THREE.Group();
  rackGroup.position.set(0.46, 0, 0.76);
  const rackBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.028, 0.19)), matOak);
  rackBase.position.y = 0.014;
  const rackTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.024, 0.19)), matOak);
  rackTop.position.y = 0.21;
  [-0.38, 0.38].forEach((sx) => {
    const pillar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 14)), matBrass);
    pillar.position.set(sx, 0.11, 0);
    rackGroup.add(pillar);
  });
  rackGroup.add(rackBase, rackTop);

  const tubeSpecs = [
    { hex: 0xef4444, fill: 0.72, cork: false },
    { hex: 0xf59e0b, fill: 0.56, cork: true },
    { hex: 0x10b981, fill: 0.84, cork: false },
    { hex: 0x3b82f6, fill: 0.68, cork: false },
    { hex: 0x8b5cf6, fill: 0.45, cork: true },
    { hex: 0xec4899, fill: 0.78, cork: false },
  ];
  tubeSpecs.forEach((t, idx) => {
    const tx = -0.3 + idx * 0.12;
    const tubeHolder = new THREE.Group();
    tubeHolder.position.set(tx, 0, 0);
    const tubeGlass = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.026, 0.27, 8, 16)), matGlass);
    tubeGlass.position.y = 0.185;
    tubeGlass.renderOrder = 4;
    const h = 0.19 * t.fill;
    const tubeLiq = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.021, h, 6, 14)),
      track(
        new THREE.MeshPhysicalMaterial({
          color: t.hex,
          emissive: t.hex,
          emissiveIntensity: 0.22,
          roughness: 0.1,
          transparent: true,
          opacity: 0.88,
        })
      )
    );
    tubeLiq.position.y = 0.075 + h * 0.5;
    tubeLiq.renderOrder = 2;
    tubeHolder.add(tubeGlass, tubeLiq);
    if (t.cork) {
      const cork = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.027, 0.021, 0.042, 14)),
        track(new THREE.MeshStandardMaterial({ color: 0xb08968, roughness: 0.92 }))
      );
      cork.position.y = 0.34;
      tubeHolder.add(cork);
    }
    rackGroup.add(tubeHolder);
    if (idx === 0) {
      registerGrabbable('test-tube-red', tubeHolder, 'glassware', {
        ru: 'Пробирка с индикатором (Красная)',
        mn: 'Улаан индикатортой хуруу шил',
        en: 'Test Tube (Red Indicator)',
      });
    } else if (idx === 2) {
      registerGrabbable('test-tube-emerald', tubeHolder, 'glassware', {
        ru: 'Пробирка с раствором Ni²⁺ (Изумруд)',
        mn: 'Ногоон Ni²⁺ хуруу шил',
        en: 'Test Tube (Emerald Ni²⁺)',
      });
    }
  });
  chemGroup.add(rackGroup);
  registerGrabbable('test-tube-rack', rackGroup, 'glassware', {
    ru: 'Штатив с 6 пробирками',
    mn: '6 хуруу шилтэй тавиур',
    en: '6-Slot Test Tube Rack',
  });

  // --- Instanced 3D Gas Bubbles (96) & Rising Vapor Plumes (44) ---
  const bubbleCount = 96;
  const bubbleInstanced = new THREE.InstancedMesh(
    track(new THREE.SphereGeometry(0.0085, 8, 8)),
    track(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.78 })),
    bubbleCount
  );
  bubbleInstanced.frustumCulled = false;
  bubbleInstanced.userData.ignoreGrab = true;
  chemGroup.add(bubbleInstanced);

  const vaporCount = 44;
  const vaporInstanced = new THREE.InstancedMesh(
    track(new THREE.SphereGeometry(0.026, 8, 8)),
    track(new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.22, depthWrite: false })),
    vaporCount
  );
  vaporInstanced.frustumCulled = false;
  vaporInstanced.userData.ignoreGrab = true;
  chemGroup.add(vaporInstanced);

  root.add(chemGroup);

  // =========================================================================
  // 4. ZONE O (FAR LEFT): OPTICS BENCH · LASER, LENS, PRISM & DISPERSION
  // =========================================================================
  const opticsGroup = new THREE.Group();
  opticsGroup.position.set(-3.32, benchY, 0.04);

  const optRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.036, 1.56)), matCastIron);
  optRail.position.set(0, 0.018, -0.02);
  optRail.castShadow = !isSoftwareGl;
  const optRailTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.014, 1.52)), matChromeSteel);
  optRailTop.position.set(0, 0.042, -0.02);
  opticsGroup.add(optRail, optRailTop);

  // Laser Emitter Chassis (Grabbable!)
  const laserGroup = new THREE.Group();
  laserGroup.position.set(0, 0, -0.64);
  const laserStand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.022, 0.16, 14)), matChromeSteel);
  laserStand.position.set(0, 0.12, 0);
  const laserBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.052, 0.052, 0.24, 20)), matAnodizedSlate);
  laserBody.rotation.x = Math.PI / 2;
  laserBody.position.set(0, 0.24, 0);
  laserBody.castShadow = !isSoftwareGl;
  const laserAperture = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.034, 0.042, 16)), matBrass);
  laserAperture.rotation.x = Math.PI / 2;
  laserAperture.position.set(0, 0.24, 0.14);
  const laserEmitterDotMat = track(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  const laserEmitterDot = new THREE.Mesh(track(new THREE.SphereGeometry(0.014, 12, 12)), laserEmitterDotMat);
  laserEmitterDot.position.set(0, 0.24, 0.162);
  laserGroup.add(laserStand, laserBody, laserAperture, laserEmitterDot);
  opticsGroup.add(laserGroup);
  registerGrabbable('laser-emitter', laserGroup, 'optics', {
    ru: 'Излучатель лазера',
    mn: 'Лазер үүсгүүр',
    en: 'Optical Laser Emitter',
  });

  // Biconvex Collimating Lens on carriage (Grabbable!)
  const lensCarriageGroup = new THREE.Group();
  lensCarriageGroup.position.set(0, 0, -0.28);
  const lensPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.016, 0.14, 12)), matChromeSteel);
  lensPost.position.set(0, 0.11, 0);
  const lensRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.088, 0.01, 10, 28)), matBrass);
  lensRing.position.set(0, 0.24, 0);
  const lensGlass = new THREE.Mesh(track(new THREE.SphereGeometry(0.084, 24, 20)), matGlass);
  lensGlass.scale.set(1, 1, 0.22);
  lensGlass.position.set(0, 0.24, 0);
  lensGlass.renderOrder = 4;
  lensCarriageGroup.add(lensPost, lensRing, lensGlass);
  opticsGroup.add(lensCarriageGroup);
  registerGrabbable('collimator-lens', lensCarriageGroup, 'optics', {
    ru: 'Двояковыпуклая линза-коллиматор',
    mn: 'Хоёр гүдгэр коллиматор линз',
    en: 'Biconvex Collimator Lens',
  });

  // Rotary Stage & Equilateral Glass Prism (Clickable + Grabbable!)
  const prismStageGroup = new THREE.Group();
  prismStageGroup.position.set(0, 0, 0.05);
  const rotaryBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.145, 0.158, 0.04, 28)), matCastIron);
  rotaryBase.position.set(0, 0.065, 0);
  const optDialTex = track(createDegreeDialTexture(renderer));
  const rotaryDial = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.138, 0.138, 0.008, 28)),
    track(new THREE.MeshStandardMaterial({ map: optDialTex, roughness: 0.35, metalness: 0.5 }))
  );
  rotaryDial.position.set(0, 0.09, 0);
  prismStageGroup.add(rotaryBase, rotaryDial);

  const prismRotaryGroup = new THREE.Group();
  prismRotaryGroup.position.set(0, 0.095, 0);
  const prismPedestal = new THREE.Mesh(track(new THREE.CylinderGeometry(0.095, 0.1, 0.025, 24)), matBrass);
  prismPedestal.position.y = 0.0125;
  const clickablePrismMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.125, 0.125, 0.23, 3)),
    matGlass
  );
  clickablePrismMesh.position.y = 0.145;
  clickablePrismMesh.renderOrder = 4;
  clickablePrismMesh.userData.interactiveType = 'prism';
  const prismCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.028, 0.028, 0.018, 12)), matBrass);
  prismCap.position.y = 0.27;
  prismRotaryGroup.add(prismPedestal, clickablePrismMesh, prismCap);
  prismStageGroup.add(prismRotaryGroup);
  opticsGroup.add(prismStageGroup);
  registerGrabbable('prism-stage', prismStageGroup, 'optics', {
    ru: 'Поворотная призма Флинтглас',
    mn: 'Эргэдэг оптик призм',
    en: 'Rotary Equilateral Glass Prism',
  });

  // Target Dispersion Screen (Grabbable!)
  const screenGroup = new THREE.Group();
  screenGroup.position.set(0.24, 0.24, 0.64);
  screenGroup.rotation.y = -0.36;
  const screenStand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.02, 0.18, 12)), matCastIron);
  screenStand.position.set(0, -0.15, 0);
  const screenFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.3, 0.024)), matAnodizedSlate);
  const screenFace = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.51, 0.25)),
    track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9, metalness: 0.02 }))
  );
  screenFace.position.z = -0.014;
  screenFace.rotation.y = Math.PI;
  screenGroup.add(screenStand, screenFrame, screenFace);
  opticsGroup.add(screenGroup);
  registerGrabbable('dispersion-screen', screenGroup, 'optics', {
    ru: 'Экран спектральной дисперсии',
    mn: 'Спектрийн дисперсийн дэлгэц',
    en: 'Spectral Dispersion Screen',
  }, 0.09);

  // Optical Beams & Projected Spots (zero runtime allocation, ignore grab)
  const laserIncidentMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const laserIncidentBeam = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.009, 0.009, 0.52, 10)),
    laserIncidentMat
  );
  laserIncidentBeam.rotation.x = Math.PI / 2;
  laserIncidentBeam.position.set(0, 0.24, -0.22);
  laserIncidentBeam.userData.ignoreGrab = true;
  opticsGroup.add(laserIncidentBeam);

  const laserMonoMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const monoRayGeo = track(new THREE.CylinderGeometry(0.0085, 0.0085, 0.68, 10));
  monoRayGeo.translate(0, 0.34, 0);
  monoRayGeo.rotateX(Math.PI / 2);
  const laserMonoBeam = new THREE.Mesh(monoRayGeo, laserMonoMat);
  laserMonoBeam.position.set(0, 0.24, 0.05);
  laserMonoBeam.userData.ignoreGrab = true;
  opticsGroup.add(laserMonoBeam);

  const laserMonoSpotMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const laserMonoSpot = new THREE.Mesh(track(new THREE.CircleGeometry(0.024, 18)), laserMonoSpotMat);
  laserMonoSpot.position.set(0.22, 0.24, 0.62);
  laserMonoSpot.rotation.y = Math.PI - 0.36;
  laserMonoSpot.userData.ignoreGrab = true;
  opticsGroup.add(laserMonoSpot);

  const spectralWavelengths = [650, 600, 575, 530, 485, 420];
  const spectralHexes = [0xef4444, 0xf97316, 0xeab308, 0x22c55e, 0x06b6d4, 0x8b5cf6];
  const dispersionRays = spectralWavelengths.map((wlNm, idx) => {
    const beamMat = track(
      new THREE.MeshBasicMaterial({
        color: spectralHexes[idx],
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const beam = new THREE.Mesh(monoRayGeo, beamMat);
    beam.position.set(0, 0.24, 0.05);
    beam.userData.ignoreGrab = true;
    opticsGroup.add(beam);

    const spotMat = track(
      new THREE.MeshBasicMaterial({
        color: spectralHexes[idx],
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const spot = new THREE.Mesh(track(new THREE.CircleGeometry(0.018, 14)), spotMat);
    spot.rotation.y = Math.PI - 0.36;
    spot.userData.ignoreGrab = true;
    opticsGroup.add(spot);

    return { beam, beamMat, spot, spotMat, wlNm };
  });

  root.add(opticsGroup);

  // =========================================================================
  // 5. ZONE E (FAR RIGHT): OHM'S LAW CIRCUIT, BULB & ELECTROLYSIS STATION
  // =========================================================================
  const electroGroup = new THREE.Group();
  electroGroup.position.set(3.26, benchY, 0.04);

  // Benchtop DC Power Supply (Grabbable!)
  const psuGroup = new THREE.Group();
  psuGroup.position.set(0, 0, -0.52);
  const psuChassis = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.24, 0.3)), matAnodizedSlate);
  psuChassis.position.set(0, 0.12, 0);
  psuChassis.castShadow = !isSoftwareGl;
  psuGroup.add(psuChassis);

  const electroLcdCanvas = document.createElement('canvas');
  electroLcdCanvas.width = 256;
  electroLcdCanvas.height = 128;
  const electroLcdCtx = electroLcdCanvas.getContext('2d');
  const electroLcdTex = track(new THREE.CanvasTexture(electroLcdCanvas));
  electroLcdTex.colorSpace = THREE.SRGBColorSpace;
  const updateElectroLcd = (v: number, a: number, w: number, closed: boolean) => {
    if (!electroLcdCtx) return;
    electroLcdCtx.fillStyle = '#090d16';
    electroLcdCtx.fillRect(0, 0, 256, 128);
    electroLcdCtx.strokeStyle = closed ? '#f59e0b' : '#475569';
    electroLcdCtx.lineWidth = 4;
    electroLcdCtx.strokeRect(3, 3, 250, 122);
    electroLcdCtx.fillStyle = '#94a3b8';
    electroLcdCtx.font = 'bold 15px monospace';
    electroLcdCtx.fillText(closed ? 'DC PSU · OUTPUT ON' : 'DC PSU · STANDBY', 16, 26);
    electroLcdCtx.fillStyle = '#38bdf8';
    electroLcdCtx.font = 'bold 34px monospace';
    electroLcdCtx.fillText(`${v.toFixed(1)}V`, 16, 68);
    electroLcdCtx.fillStyle = '#facc15';
    electroLcdCtx.fillText(`${a.toFixed(2)}A`, 132, 68);
    electroLcdCtx.fillStyle = '#fb923c';
    electroLcdCtx.font = 'bold 20px monospace';
    electroLcdCtx.fillText(`P = ${w.toFixed(2)} W`, 16, 108);
    electroLcdTex.needsUpdate = true;
  };
  updateElectroLcd(6.0, 0.75, 4.5, true);

  const psuScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.32, 0.14)),
    track(new THREE.MeshBasicMaterial({ map: electroLcdTex }))
  );
  psuScreen.position.set(0, 0.145, 0.152);
  psuGroup.add(psuScreen);

  const postPlus = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.036, 12)), matCrimson);
  postPlus.rotation.x = Math.PI / 2;
  postPlus.position.set(0.16, 0.045, 0.16);
  const postMinus = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.036, 12)), matCastIron);
  postMinus.rotation.x = Math.PI / 2;
  postMinus.position.set(-0.16, 0.045, 0.16);
  psuGroup.add(postPlus, postMinus);
  electroGroup.add(psuGroup);
  registerGrabbable('dc-psu', psuGroup, 'electro', {
    ru: 'Лабораторный блок питания DC',
    mn: 'Тогтмол гүйдлийн тэжээлийн блок',
    en: 'Laboratory DC Power Supply',
  });

  // Analog Panel Ammeter (Grabbable!)
  const ammeterGroup = new THREE.Group();
  ammeterGroup.position.set(-0.2, 0, 0.02);
  ammeterGroup.rotation.y = 0.25;
  const ammeterBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.22, 0.18)), matCastIron);
  ammeterBox.position.y = 0.11;
  ammeterBox.castShadow = !isSoftwareGl;
  const ammeterDialTex = track(createAmmeterDialTexture(renderer));
  const ammeterFace = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.2, 0.17)),
    track(new THREE.MeshStandardMaterial({ map: ammeterDialTex, roughness: 0.4 }))
  );
  ammeterFace.position.set(0, 0.01, 0.092);
  ammeterBox.add(ammeterFace);

  const ammeterNeedleGroup = new THREE.Group();
  ammeterNeedleGroup.position.set(0, -0.025, 0.098);
  const amNeedle = new THREE.Mesh(track(new THREE.BoxGeometry(0.008, 0.095, 0.006)), matCrimson);
  amNeedle.position.y = 0.048;
  ammeterNeedleGroup.add(amNeedle);
  ammeterBox.add(ammeterNeedleGroup);
  ammeterGroup.add(ammeterBox);
  electroGroup.add(ammeterGroup);
  registerGrabbable('ammeter', ammeterGroup, 'electro', {
    ru: 'Стрелочный амперметр 0–3 A',
    mn: 'Зүүтэй амперметр 0–3 A',
    en: 'Analog DC Ammeter (0–3 A)',
  });

  // Interactive Knife Switch (Clickable + Grabbable!)
  const switchGroup = new THREE.Group();
  switchGroup.position.set(0.22, 0, 0.02);
  const switchBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.032, 0.26)), matOak);
  switchBase.position.y = 0.016;
  const jaw1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.022, 0.055, 0.025)), matBrass);
  jaw1.position.set(0, 0.055, -0.08);
  const jaw2 = jaw1.clone();
  jaw2.position.z = 0.08;
  switchGroup.add(switchBase, jaw1, jaw2);

  const knifeBladeGroup = new THREE.Group();
  knifeBladeGroup.position.set(0, 0.06, -0.08);
  const bladeBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.012, 0.018, 0.18)), matCopper);
  bladeBar.position.set(0, 0, 0.09);
  const clickableSwitchMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.075, 14)), matCrimson);
  clickableSwitchMesh.rotation.x = Math.PI / 2;
  clickableSwitchMesh.position.set(0, 0.012, 0.205);
  clickableSwitchMesh.userData.interactiveType = 'switch';
  knifeBladeGroup.add(bladeBar, clickableSwitchMesh);
  switchGroup.add(knifeBladeGroup);
  electroGroup.add(switchGroup);
  registerGrabbable('knife-switch', switchGroup, 'electro', {
    ru: 'Рубильник (ключ цепи)',
    mn: 'Хэлхээний хутган унтраалга',
    en: 'Copper Knife Switch',
  });

  // Edison Tungsten Bulb on Porcelain Socket (Grabbable!)
  const bulbGroup = new THREE.Group();
  bulbGroup.position.set(0.24, 0, 0.56);
  const bulbBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.082, 0.095, 0.04, 24)), matWhitePtfe);
  bulbBase.position.y = 0.02;
  const bulbSocket = new THREE.Mesh(track(new THREE.CylinderGeometry(0.042, 0.045, 0.05, 20)), matBrass);
  bulbSocket.position.y = 0.065;
  const bulbGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.85,
      transparent: true,
      opacity: isSoftwareGl ? 0.36 : 0.9,
      depthWrite: false,
    })
  );
  const bulbGlobe = new THREE.Mesh(track(new THREE.SphereGeometry(0.086, 24, 20)), bulbGlassMat);
  bulbGlobe.position.y = 0.165;
  bulbGlobe.renderOrder = 4;
  const bulbFilamentMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      emissive: 0xffb703,
      emissiveIntensity: 1.5,
      roughness: 0.3,
    })
  );
  const bulbFilament = new THREE.Mesh(track(new THREE.TorusGeometry(0.026, 0.005, 8, 18, Math.PI * 1.4)), bulbFilamentMat);
  bulbFilament.rotation.z = -Math.PI * 0.2;
  bulbFilament.position.y = 0.165;
  const bulbPointLight = new THREE.PointLight(0xffcf70, 0.6, 1.5, 2);
  bulbPointLight.position.y = 0.17;
  bulbGroup.add(bulbBase, bulbSocket, bulbGlobe, bulbFilament, bulbPointLight);
  electroGroup.add(bulbGroup);
  registerGrabbable('edison-bulb', bulbGroup, 'electro', {
    ru: 'Лампа накаливания на патроне',
    mn: 'Улайсах гэрлийн чийдэн',
    en: 'Tungsten Filament Bulb',
  });

  // Electrolysis Beaker Cell + Cathode/Anode Gas Tubes (Grabbable!)
  const cellGroup = new THREE.Group();
  cellGroup.position.set(-0.18, 0, 0.58);
  const cellTray = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.028, 0.24)), matCastIron);
  cellTray.position.y = 0.014;
  const cellTank = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.22, 0.2)), matGlass);
  cellTank.position.y = 0.138;
  cellTank.renderOrder = 4;
  const cellLiq = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.264, 0.155, 0.184)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, roughness: 0.1, transparent: true, opacity: 0.48 }))
  );
  cellLiq.position.y = 0.108;
  cellLiq.renderOrder = 2;
  cellGroup.add(cellTray, cellTank, cellLiq);

  [-0.068, 0.068].forEach((ex, idx) => {
    const electrode = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.008, 0.008, 0.17, 10)),
      idx === 0 ? matChromeSteel : matCopper
    );
    electrode.position.set(ex, 0.125, 0);
    const gasTube = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.024, 0.18, 6, 14)), matGlass);
    gasTube.position.set(ex, 0.195, 0);
    gasTube.renderOrder = 4;
    cellGroup.add(electrode, gasTube);
  });

  const electroBubbleCount = 60;
  const electroBubbleInstanced = new THREE.InstancedMesh(
    track(new THREE.SphereGeometry(0.006, 6, 6)),
    track(new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.85 })),
    electroBubbleCount
  );
  electroBubbleInstanced.frustumCulled = false;
  electroBubbleInstanced.userData.ignoreGrab = true;
  cellGroup.add(electroBubbleInstanced);
  electroGroup.add(cellGroup);
  registerGrabbable('electrolysis-cell', cellGroup, 'electro', {
    ru: 'Электролизёр H₂ / O₂ (аппарат Гофмана)',
    mn: 'Электролизийн ванн (H₂ / O₂)',
    en: 'Electrolysis Cell (H₂ / O₂)',
  });

  // Circuit Wire Reference Anchor (used by Magnetic Compass Ørsted calculation!)
  const circuitWireAnchorGroup = new THREE.Group();
  circuitWireAnchorGroup.position.set(-0.22, 0.03, 0.25);
  electroGroup.add(circuitWireAnchorGroup);

  const wireCurveRed = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.16, 0.045, -0.36),
    new THREE.Vector3(0.26, 0.02, -0.18),
    new THREE.Vector3(0.22, 0.03, -0.06),
  ]);
  const wireCurveBlack = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.16, 0.045, -0.36),
    new THREE.Vector3(-0.26, 0.02, -0.18),
    new THREE.Vector3(-0.2, 0.03, 0.02),
    new THREE.Vector3(-0.25, 0.02, 0.36),
    new THREE.Vector3(-0.24, 0.05, 0.58),
  ]);
  const wireCurveBridge = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.22, 0.03, 0.1),
    new THREE.Vector3(0.24, 0.025, 0.35),
    new THREE.Vector3(0.24, 0.03, 0.52),
    new THREE.Vector3(-0.1, 0.04, 0.58),
  ]);
  [wireCurveRed, wireCurveBlack, wireCurveBridge].forEach((curve, idx) => {
    const wire = new THREE.Mesh(
      track(new THREE.TubeGeometry(curve, 20, 0.007, 8, false)),
      idx === 0 ? matCrimson : idx === 1 ? matRubber : matCopper
    );
    wire.userData.ignoreGrab = true;
    electroGroup.add(wire);
  });

  root.add(electroGroup);

  // =========================================================================
  // 6. CENTER APPARATUS & EXTENDED PRECISION INSTRUMENTS (ALL GRABBABLE!)
  // =========================================================================
  const centerGroup = new THREE.Group();
  centerGroup.position.set(-0.24, benchY, 0);

  // --- Compound Optical Microscope (Clickable + Grabbable!) ---
  const microGroup = new THREE.Group();
  microGroup.position.set(-0.08, 0, -0.34);
  const microFoot = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.034, 0.32)), matCastIron);
  microFoot.position.y = 0.017;
  microFoot.castShadow = !isSoftwareGl;
  const microLamp = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.036, 0.042, 0.028, 18)),
    track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 0.55 }))
  );
  microLamp.position.set(0, 0.042, 0.04);
  const microPillar = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.32, 0.068)), matAnodizedSlate);
  microPillar.position.set(0, 0.19, -0.1);
  microPillar.rotation.x = 0.12;
  const microStage = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.018, 0.18)), matCastIron);
  microStage.position.set(0, 0.175, 0.02);
  const microSlide = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.004, 0.038)), matGlass);
  microSlide.position.set(0, 0.187, 0.03);
  const microKnob = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.026, 0.095, 16)), matBrass);
  microKnob.rotation.z = Math.PI / 2;
  microKnob.position.set(0, 0.13, -0.1);
  const microHead = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.036, 0.14, 18)), matAnodizedSlate);
  microHead.position.set(0, 0.38, -0.02);
  const microEyepiece = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.024, 0.15, 16)), matChromeSteel);
  microEyepiece.position.set(0, 0.46, 0.04);
  microEyepiece.rotation.x = 0.62;
  const clickableMicroscopeMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.5, 0.3)), track(new THREE.MeshBasicMaterial({ visible: false })));
  clickableMicroscopeMesh.position.set(0, 0.25, 0);
  clickableMicroscopeMesh.userData.interactiveType = 'microscope';
  microGroup.add(microFoot, microLamp, microPillar, microStage, microSlide, microKnob, microHead, microEyepiece, clickableMicroscopeMesh);

  const microscopeTurretGroup = new THREE.Group();
  microscopeTurretGroup.position.set(0, 0.3, 0.02);
  const turretPlate = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.048, 0.018, 20)), matChromeSteel);
  microscopeTurretGroup.add(turretPlate);
  [
    { a: 0, h: 0.055, col: 0xef4444 },
    { a: (Math.PI * 2) / 3, h: 0.072, col: 0xfacc15 },
    { a: (Math.PI * 4) / 3, h: 0.088, col: 0x3b82f6 },
  ].forEach((lens) => {
    const objBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.011, 0.008, lens.h, 12)), matChromeSteel);
    objBody.position.set(Math.sin(lens.a) * 0.028, -lens.h / 2 - 0.008, Math.cos(lens.a) * 0.028);
    const objRing = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 12)),
      track(new THREE.MeshStandardMaterial({ color: lens.col, roughness: 0.35 }))
    );
    objRing.position.set(Math.sin(lens.a) * 0.028, -0.022, Math.cos(lens.a) * 0.028);
    microscopeTurretGroup.add(objBody, objRing);
  });
  microGroup.add(microscopeTurretGroup);
  centerGroup.add(microGroup);
  registerGrabbable('microscope', microGroup, 'analytical', {
    ru: 'Биологический микроскоп (4× / 10× / 40×)',
    mn: 'Биологийн микроскоп (4× / 10× / 40×)',
    en: 'Compound Microscope (4× / 10× / 40×)',
  });

  // --- Digital Lab Stopwatch (Clickable + Grabbable!) ---
  const stopwatchGroup = new THREE.Group();
  stopwatchGroup.position.set(-0.14, 0, 0.42);
  const swCase = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.095, 0.17)), matAnodizedSlate);
  swCase.position.y = 0.0475;
  swCase.castShadow = !isSoftwareGl;
  const swLcdCanvas = document.createElement('canvas');
  swLcdCanvas.width = 256;
  swLcdCanvas.height = 128;
  const swLcdCtx = swLcdCanvas.getContext('2d');
  const swLcdTex = track(new THREE.CanvasTexture(swLcdCanvas));
  swLcdTex.colorSpace = THREE.SRGBColorSpace;
  const updateStopwatchLcd = (seconds: number, running: boolean) => {
    if (!swLcdCtx) return;
    swLcdCtx.fillStyle = '#0f172a';
    swLcdCtx.fillRect(0, 0, 256, 128);
    swLcdCtx.strokeStyle = running ? '#22c55e' : '#64748b';
    swLcdCtx.lineWidth = 4;
    swLcdCtx.strokeRect(3, 3, 250, 122);
    swLcdCtx.fillStyle = running ? '#4ade80' : '#94a3b8';
    swLcdCtx.font = 'bold 16px monospace';
    swLcdCtx.fillText(running ? 'TIMER · RUNNING' : 'TIMER · PAUSED', 16, 28);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    const text = `${String(mins).padStart(2, '0')}:${secs.toFixed(1).padStart(4, '0')}`;
    swLcdCtx.fillStyle = '#f8fafc';
    swLcdCtx.font = 'bold 48px monospace';
    swLcdCtx.fillText(text, 16, 90);
    swLcdTex.needsUpdate = true;
  };
  updateStopwatchLcd(0, false);

  const swScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.18, 0.088)),
    track(new THREE.MeshBasicMaterial({ map: swLcdTex }))
  );
  swScreen.position.set(0, 0.068, 0.087);
  swScreen.rotation.x = -0.35;
  const clickableStopwatchMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.018, 0.018, 0.028, 12)),
    track(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35 }))
  );
  clickableStopwatchMesh.position.set(-0.05, 0.106, 0.01);
  clickableStopwatchMesh.userData.interactiveType = 'stopwatch';
  const swBtnReset = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.024, 12)), matCrimson);
  swBtnReset.position.set(0.05, 0.104, 0.01);
  stopwatchGroup.add(swCase, swScreen, clickableStopwatchMesh, swBtnReset);
  centerGroup.add(stopwatchGroup);
  registerGrabbable('stopwatch', stopwatchGroup, 'analytical', {
    ru: 'Цифровой лабораторный секундомер',
    mn: 'Тоон лабораторийн секундомер',
    en: 'Digital Lab Stopwatch',
  });

  // --- Separate Porcelain Mortar & Pestle + 2 Separate Petri Dishes ---
  const mortarGroup = new THREE.Group();
  mortarGroup.position.set(-0.14, 0, 0.88);
  const mortarBowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.095, 0.062, 0.088, 24)), matWhitePtfe);
  mortarBowl.position.y = 0.044;
  mortarBowl.castShadow = !isSoftwareGl;
  const mortarPowder = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.074, 0.074, 0.012, 18)),
    track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.95 }))
  );
  mortarPowder.position.y = 0.068;
  mortarGroup.add(mortarBowl, mortarPowder);
  centerGroup.add(mortarGroup);
  registerGrabbable('mortar-bowl', mortarGroup, 'tool', {
    ru: 'Фарфоровая ступка с порошком CuSO₄',
    mn: 'CuSO₄ нунтагтай шаазан уур',
    en: 'Porcelain Mortar Bowl',
  });

  const pestleGroup = new THREE.Group();
  pestleGroup.position.set(-0.11, 0.095, 0.88);
  pestleGroup.rotation.z = -0.58;
  const pestle = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.015, 0.13, 6, 12)), matWhitePtfe);
  pestleGroup.add(pestle);
  centerGroup.add(pestleGroup);
  registerGrabbable('pestle-rod', pestleGroup, 'tool', {
    ru: 'Фарфоровый пестик',
    mn: 'Шаазан нүдүүр',
    en: 'Porcelain Pestle',
  });

  [0, 1].forEach((layer) => {
    const petriGroup = new THREE.Group();
    petriGroup.position.set(0.16, layer * 0.026, 0.86);
    const petri = new THREE.Mesh(track(new THREE.CylinderGeometry(0.078, 0.078, 0.022, 24, 1, true)), matGlass);
    petri.position.y = 0.012;
    petri.renderOrder = 4;
    const agar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.072, 0.072, 0.008, 20)),
      track(new THREE.MeshStandardMaterial({ color: layer === 0 ? 0xfef3c7 : 0xa7f3d0, roughness: 0.35, transparent: true, opacity: 0.78 }))
    );
    agar.position.y = 0.008;
    petriGroup.add(petri, agar);
    centerGroup.add(petriGroup);
    registerGrabbable(
      layer === 0 ? 'petri-dish-1' : 'petri-dish-2',
      petriGroup,
      'glassware',
      layer === 0
        ? { ru: 'Чашка Петри №1 (питательный агар)', mn: 'Петрийн аяга №1 (агар)', en: 'Petri Dish #1 (Agar)' }
        : { ru: 'Чашка Петри №2 (культура)', mn: 'Петрийн аяга №2', en: 'Petri Dish #2 (Culture)' }
    );
  });

  // --- Squeeze LDPE Wash Bottle (Grabbable!) ---
  const washGroup = new THREE.Group();
  washGroup.position.set(0.16, 0, -0.68);
  const washBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.058, 0.058, 0.2, 20)),
    track(new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.35, transparent: true, opacity: 0.75 }))
  );
  washBody.position.y = 0.1;
  const washCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.028, 0.032, 0.034, 16)), matAnodizedBlue);
  washCap.position.y = 0.215;
  const washNozzle = new THREE.Mesh(
    track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.23, 0), new THREE.Vector3(0, 0.28, 0), new THREE.Vector3(0.08, 0.26, 0.04)]), 12, 0.0045, 8, false)),
    matWhitePtfe
  );
  washGroup.add(washBody, washCap, washNozzle);
  centerGroup.add(washGroup);
  registerGrabbable('wash-bottle', washGroup, 'tool', {
    ru: 'Промывалка с водой (LDPE)',
    mn: 'Угаагч сав (нэрмэл ус)',
    en: 'Squeeze Wash Bottle',
  });

  // --- Brushed Steel Vernier Caliper (Grabbable!) ---
  const caliperGroup = new THREE.Group();
  caliperGroup.position.set(-2.22, 0, 0.96);
  caliperGroup.rotation.y = 0.22;
  const caliperBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.008, 0.03)), matChromeSteel);
  caliperBar.position.y = 0.005;
  const caliperJaw1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.024, 0.008, 0.075)), matChromeSteel);
  caliperJaw1.position.set(-0.14, 0.006, 0.03);
  const caliperJaw2 = caliperJaw1.clone();
  caliperJaw2.position.set(-0.06, 0.006, 0.03);
  caliperGroup.add(caliperBar, caliperJaw1, caliperJaw2);
  centerGroup.add(caliperGroup);
  registerGrabbable('vernier-caliper', caliperGroup, 'tool', {
    ru: 'Штангенциркуль стальной',
    mn: 'Ган штангенциркуль',
    en: 'Stainless Vernier Caliper',
  });

  // =========================================================================
  // 7. NEW PRECISION LAB APPARATUS: OSCILLOSCOPE, CENTRIFUGE, COMPASS,
  //    GEIGER COUNTER + URANIUM SAMPLE, SEPARATORY FUNNEL, SPIRIT LAMP,
  //    CRUCIBLE + TONGS, MICROPIPETTE + STAND
  // =========================================================================
  const extraGroup = new THREE.Group();
  extraGroup.position.set(0, benchY, 0);

  // 7a. Dual-Trace CRT Bench Oscilloscope
  const oscGroup = new THREE.Group();
  oscGroup.position.set(-2.48, 0, -0.58);
  oscGroup.rotation.y = 0.16;
  const oscChassis = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.28, 0.34)), matAnodizedSlate);
  oscChassis.position.y = 0.14;
  oscChassis.castShadow = !isSoftwareGl;
  const oscBezel = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.2, 0.02)), matCastIron);
  oscBezel.position.set(-0.08, 0.15, 0.172);
  const oscCanvas = document.createElement('canvas');
  oscCanvas.width = 256;
  oscCanvas.height = 192;
  const oscCtx = oscCanvas.getContext('2d');
  const oscTex = track(new THREE.CanvasTexture(oscCanvas));
  oscTex.colorSpace = THREE.SRGBColorSpace;
  const updateOscilloscopeLcd = (freqHz: number, ampV: number, phase: number, active: boolean) => {
    if (!oscCtx) return;
    oscCtx.fillStyle = '#03120e';
    oscCtx.fillRect(0, 0, 256, 192);
    oscCtx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
    oscCtx.lineWidth = 1;
    for (let x = 0; x <= 256; x += 32) {
      oscCtx.beginPath();
      oscCtx.moveTo(x, 0);
      oscCtx.lineTo(x, 192);
      oscCtx.stroke();
    }
    for (let y = 0; y <= 192; y += 32) {
      oscCtx.beginPath();
      oscCtx.moveTo(0, y);
      oscCtx.lineTo(256, y);
      oscCtx.stroke();
    }
    oscCtx.strokeStyle = active ? '#34d399' : '#475569';
    oscCtx.lineWidth = 2.6;
    oscCtx.beginPath();
    const normA = Math.min(1, ampV / 12) * 58;
    const normF = (freqHz / 120) * Math.PI * 2;
    for (let x = 0; x <= 256; x += 4) {
      const y = 96 - Math.sin((x / 256) * normF + phase) * (active ? normA : 2);
      if (x === 0) oscCtx.moveTo(x, y);
      else oscCtx.lineTo(x, y);
    }
    oscCtx.stroke();

    oscCtx.strokeStyle = active ? '#38bdf8' : '#334155';
    oscCtx.lineWidth = 1.8;
    oscCtx.beginPath();
    for (let x = 0; x <= 256; x += 4) {
      const y = 96 - Math.cos((x / 256) * normF * 2 + phase * 1.4) * (active ? normA * 0.45 : 1);
      if (x === 0) oscCtx.moveTo(x, y);
      else oscCtx.lineTo(x, y);
    }
    oscCtx.stroke();

    oscCtx.fillStyle = '#a7f3d0';
    oscCtx.font = 'bold 13px monospace';
    oscCtx.fillText(`CH1 ${ampV.toFixed(1)}V · ${freqHz.toFixed(0)}Hz`, 10, 18);
    oscTex.needsUpdate = true;
  };
  updateOscilloscopeLcd(240, 6.0, 0, true);
  const oscScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.21, 0.165)),
    track(new THREE.MeshBasicMaterial({ map: oscTex }))
  );
  oscScreen.position.set(-0.08, 0.15, 0.184);
  [0.09, 0.15, 0.21].forEach((ky) => {
    const knob = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.02, 0.022, 14)), matChromeSteel);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(0.11, ky, 0.175);
    oscGroup.add(knob);
  });
  const oscHandle = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.018, 0.04)), matCastIron);
  oscHandle.position.set(0, 0.29, 0);
  oscGroup.add(oscChassis, oscBezel, oscScreen, oscHandle);
  extraGroup.add(oscGroup);
  registerGrabbable('oscilloscope', oscGroup, 'electro', {
    ru: 'Двухканальный осциллограф ЭЛТ',
    mn: 'Хос сувагт осциллограф',
    en: 'Dual-Trace Bench Oscilloscope',
  });

  // 7b. Microcentrifuge with Spinning Rotor (centrifugeRpm controlled!)
  const centGroup = new THREE.Group();
  centGroup.position.set(0.45, 0, -0.58);
  const centBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.17, 0.195, 0.16, 28)), matWhitePtfe);
  centBody.position.y = 0.08;
  centBody.castShadow = !isSoftwareGl;
  const centAccent = new THREE.Mesh(track(new THREE.CylinderGeometry(0.172, 0.172, 0.028, 28)), matAnodizedBlue);
  centAccent.position.y = 0.135;
  const centWell = new THREE.Mesh(track(new THREE.CylinderGeometry(0.135, 0.135, 0.02, 24)), matCastIron);
  centWell.position.y = 0.162;

  const centrifugeRotorGroup = new THREE.Group();
  centrifugeRotorGroup.position.y = 0.175;
  const rotorHub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.042, 0.032, 18)), matChromeSteel);
  centrifugeRotorGroup.add(rotorHub);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const holder = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.011, 0.056, 12)), matAnodizedBlue);
    holder.position.set(Math.cos(a) * 0.082, 0.008, Math.sin(a) * 0.082);
    holder.rotation.order = 'YXZ';
    holder.rotation.y = -a;
    holder.rotation.z = -0.58;
    const tubeCap = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.013, 0.013, 0.014, 12)),
      i % 2 === 0 ? matCrimson : matBrass
    );
    tubeCap.position.set(Math.cos(a) * 0.068, 0.034, Math.sin(a) * 0.068);
    centrifugeRotorGroup.add(holder, tubeCap);
  }
  const centDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.155, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    matGlass
  );
  centDome.position.y = 0.16;
  centDome.scale.y = 0.58;
  centDome.renderOrder = 4;
  centGroup.add(centBody, centAccent, centWell, centrifugeRotorGroup, centDome);
  extraGroup.add(centGroup);
  registerGrabbable('centrifuge', centGroup, 'analytical', {
    ru: 'Микроцентрифуга (до 6000 об/мин)',
    mn: 'Микроцентрифуг (6000 эрг/мин)',
    en: 'Laboratory Microcentrifuge',
  });

  // 7c. Ørsted Brass Magnetic Compass (Needle deflects by DC current + 3D distance!)
  const compassBodyGroup = new THREE.Group();
  compassBodyGroup.position.set(2.58, 0, 0.72);
  const compBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.115, 0.125, 0.024, 28)), matOak);
  compBase.position.y = 0.012;
  const compBezel = new THREE.Mesh(track(new THREE.TorusGeometry(0.102, 0.014, 12, 28)), matBrass);
  compBezel.rotation.x = Math.PI / 2;
  compBezel.position.y = 0.032;
  const compDial = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.095, 0.095, 0.008, 24)),
    track(new THREE.MeshStandardMaterial({ map: optDialTex, roughness: 0.4 }))
  );
  compDial.position.y = 0.024;
  const compassNeedleGroup = new THREE.Group();
  compassNeedleGroup.position.y = 0.038;
  const needleNorth = new THREE.Mesh(track(new THREE.ConeGeometry(0.013, 0.075, 4)), matCrimson);
  needleNorth.rotation.x = Math.PI / 2;
  needleNorth.position.z = 0.038;
  const needleSouth = new THREE.Mesh(track(new THREE.ConeGeometry(0.013, 0.075, 4)), matChromeSteel);
  needleSouth.rotation.x = -Math.PI / 2;
  needleSouth.position.z = -0.038;
  const needlePin = new THREE.Mesh(track(new THREE.SphereGeometry(0.012, 10, 10)), matBrass);
  compassNeedleGroup.add(needleNorth, needleSouth, needlePin);
  const compGlass = new THREE.Mesh(track(new THREE.CylinderGeometry(0.098, 0.098, 0.008, 24)), matGlass);
  compGlass.position.y = 0.048;
  compGlass.renderOrder = 4;
  compassBodyGroup.add(compBase, compBezel, compDial, compassNeedleGroup, compGlass);
  extraGroup.add(compassBodyGroup);
  registerGrabbable('magnetic-compass', compassBodyGroup, 'physics', {
    ru: 'Магнитный компас Эрстеда',
    mn: 'Эрстедийн соронзон луужин',
    en: 'Ørsted Magnetic Compass',
  });

  // 7d. Digital Geiger-Müller Counter + Luminous Uranium Mineral Sample
  const geigerBodyGroup = new THREE.Group();
  geigerBodyGroup.position.set(-2.55, 0, 0.44);
  geigerBodyGroup.rotation.y = 0.22;
  const gMatYellow = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.14 }));
  const geigerCase = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.07, 0.28)), gMatYellow);
  geigerCase.position.y = 0.035;
  geigerCase.castShadow = !isSoftwareGl;
  const gCanvas = document.createElement('canvas');
  gCanvas.width = 256;
  gCanvas.height = 128;
  const gCtx = gCanvas.getContext('2d');
  const gTex = track(new THREE.CanvasTexture(gCanvas));
  gTex.colorSpace = THREE.SRGBColorSpace;
  const updateGeigerLcd = (cpm: number, doseUSvH: number) => {
    if (!gCtx) return;
    gCtx.fillStyle = '#090f15';
    gCtx.fillRect(0, 0, 256, 128);
    gCtx.strokeStyle = cpm > 350 ? '#ef4444' : cpm > 90 ? '#f59e0b' : '#22c55e';
    gCtx.lineWidth = 4;
    gCtx.strokeRect(3, 3, 250, 122);
    gCtx.fillStyle = '#94a3b8';
    gCtx.font = 'bold 14px monospace';
    gCtx.fillText('GEIGER-MULLER · γ/β', 14, 24);
    gCtx.fillStyle = cpm > 350 ? '#f87171' : '#facc15';
    gCtx.font = 'bold 42px monospace';
    gCtx.fillText(`${Math.round(cpm)} CPM`, 14, 76);
    gCtx.fillStyle = '#38bdf8';
    gCtx.font = 'bold 18px monospace';
    gCtx.fillText(`${doseUSvH.toFixed(2)} uSv/h`, 14, 110);
    gTex.needsUpdate = true;
  };
  updateGeigerLcd(28, 0.14);
  const gScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.16, 0.088)),
    track(new THREE.MeshBasicMaterial({ map: gTex }))
  );
  gScreen.rotation.x = -Math.PI / 2 + 0.16;
  gScreen.position.set(0, 0.074, 0.03);
  const gWand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 0.025, 18)), matChromeSteel);
  gWand.position.set(0.11, 0.045, -0.09);
  geigerBodyGroup.add(geigerCase, gScreen, gWand);
  extraGroup.add(geigerBodyGroup);
  registerGrabbable('geiger-counter', geigerBodyGroup, 'physics', {
    ru: 'Счётчик Гейгера-Мюллера',
    mn: 'Гейгер–Мюллерийн тоолуур',
    en: 'Digital Geiger-Müller Counter',
  });

  const uraniumSampleGroup = new THREE.Group();
  uraniumSampleGroup.position.set(-2.22, 0, 0.72);
  const watchGlass = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.052, 0.014, 24)), matGlass);
  watchGlass.position.y = 0.007;
  watchGlass.renderOrder = 4;
  const uraniumMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x84cc16,
      emissive: 0x65a30d,
      emissiveIntensity: 0.95,
      roughness: 0.35,
      metalness: 0.25,
    })
  );
  const uraniumCore = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.038, 0)), uraniumMat);
  uraniumCore.position.y = 0.042;
  uraniumSampleGroup.add(watchGlass, uraniumCore);
  extraGroup.add(uraniumSampleGroup);
  registerGrabbable('uranium-sample', uraniumSampleGroup, 'reagent', {
    ru: 'Минерал урановой руды (²³⁸U)',
    mn: 'Ураны хүдрийн дээж (²³⁸U)',
    en: 'Uranium Mineral Sample (²³⁸U)',
  });

  // 7e. Separatory Funnel on Compact Ring Stand (two-phase liquid extraction!)
  const sepGroup = new THREE.Group();
  sepGroup.position.set(2.38, 0, -0.52);
  const sepBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.028, 0.22)), matCastIron);
  sepBase.position.y = 0.014;
  const sepPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.01, 0.01, 0.62, 12)), matChromeSteel);
  sepPost.position.set(-0.07, 0.32, -0.05);
  const sepRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.055, 0.006, 8, 20)), matBrass);
  sepRing.rotation.x = Math.PI / 2;
  sepRing.position.set(0.01, 0.38, 0);
  const sepBody = new THREE.Mesh(track(new THREE.ConeGeometry(0.072, 0.24, 24, 1, true)), matGlass);
  sepBody.rotation.x = Math.PI;
  sepBody.position.set(0.01, 0.38, 0);
  sepBody.renderOrder = 4;
  const sepDome = new THREE.Mesh(track(new THREE.SphereGeometry(0.072, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)), matGlass);
  sepDome.position.set(0.01, 0.5, 0);
  sepDome.renderOrder = 4;
  const sepStem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.005, 0.14, 10)), matGlass);
  sepStem.position.set(0.01, 0.2, 0);
  const sepBottomLayer = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.054, 0.11, 20)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.1, transparent: true, opacity: 0.8 }))
  );
  sepBottomLayer.rotation.x = Math.PI;
  sepBottomLayer.position.set(0.01, 0.34, 0);
  const sepTopLayer = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.066, 0.054, 0.06, 20)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x10b981, roughness: 0.1, transparent: true, opacity: 0.72 }))
  );
  sepTopLayer.position.set(0.01, 0.425, 0);
  sepGroup.add(sepBase, sepPost, sepRing, sepBody, sepDome, sepStem, sepBottomLayer, sepTopLayer);
  extraGroup.add(sepGroup);
  registerGrabbable('separatory-funnel', sepGroup, 'glassware', {
    ru: 'Делительная воронка на штативе',
    mn: 'Ялгагч юүлүүр (хоёр давхарга)',
    en: 'Separatory Funnel on Ring Stand',
  });

  // 7f. Alcohol Spirit Lamp + Removable Brass Cap
  const spiritGroup = new THREE.Group();
  spiritGroup.position.set(0.14, 0, -0.58);
  const spBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.062, 0.08, 0.11, 20)), matGlass);
  spBody.position.y = 0.055;
  spBody.renderOrder = 4;
  const spAlcohol = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.056, 0.074, 0.065, 18)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x93c5fd, roughness: 0.1, transparent: true, opacity: 0.6 }))
  );
  spAlcohol.position.y = 0.036;
  const spNeck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.024, 0.024, 14)), matBrass);
  spNeck.position.y = 0.122;
  const spWick = new THREE.Mesh(track(new THREE.CylinderGeometry(0.006, 0.006, 0.036, 8)), matWhitePtfe);
  spWick.position.y = 0.142;
  spiritGroup.add(spBody, spAlcohol, spNeck, spWick);
  extraGroup.add(spiritGroup);
  registerGrabbable('spirit-lamp', spiritGroup, 'tool', {
    ru: 'Спиртовка лабораторная',
    mn: 'Спиртэн дэн',
    en: 'Alcohol Spirit Lamp',
  });

  const spiritCapGroup = new THREE.Group();
  spiritCapGroup.position.set(0.27, 0, -0.58);
  const spCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.028, 0.042, 16)), matBrass);
  spCap.position.y = 0.021;
  spiritCapGroup.add(spCap);
  extraGroup.add(spiritCapGroup);
  registerGrabbable('spirit-cap', spiritCapGroup, 'tool', {
    ru: 'Колпачок спиртовки',
    mn: 'Спиртэн дэнгийн таг',
    en: 'Brass Spirit Lamp Cap',
  });

  // 7g. Porcelain Crucible + Stainless Crucible Tongs
  const crucibleGroup = new THREE.Group();
  crucibleGroup.position.set(1.98, 0, 1.02);
  const cruCup = new THREE.Mesh(track(new THREE.CylinderGeometry(0.058, 0.034, 0.072, 22)), matWhitePtfe);
  cruCup.position.y = 0.036;
  const cruSalt = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.042, 0.042, 0.012, 16)),
    track(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.9 }))
  );
  cruSalt.position.y = 0.048;
  crucibleGroup.add(cruCup, cruSalt);
  extraGroup.add(crucibleGroup);
  registerGrabbable('porcelain-crucible', crucibleGroup, 'glassware', {
    ru: 'Фарфоровый тигель для прокаливания',
    mn: 'Шаазан тигель',
    en: 'Porcelain Crucible',
  });

  const tongsGroup = new THREE.Group();
  tongsGroup.position.set(2.16, 0.008, 1.04);
  tongsGroup.rotation.y = 0.35;
  const armA = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.008, 0.012)), matChromeSteel);
  armA.rotation.y = 0.14;
  const armB = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.008, 0.012)), matChromeSteel);
  armB.rotation.y = -0.14;
  const pivotScrew = new THREE.Mesh(track(new THREE.CylinderGeometry(0.01, 0.01, 0.014, 10)), matBrass);
  tongsGroup.add(armA, armB, pivotScrew);
  extraGroup.add(tongsGroup);
  registerGrabbable('crucible-tongs', tongsGroup, 'tool', {
    ru: 'Тигельные щипцы из стали',
    mn: 'Тигелийн ган хавчаар',
    en: 'Stainless Crucible Tongs',
  });

  // 7h. Precision Micropipette + Acrylic Stand
  const pipetteStandGroup = new THREE.Group();
  pipetteStandGroup.position.set(0.45, 0, 1.08);
  const psBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.018, 0.14)), matAnodizedSlate);
  psBase.position.y = 0.009;
  const psPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.01, 0.012, 0.28, 12)), matChromeSteel);
  psPost.position.set(0, 0.15, -0.04);
  const psArm = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.016, 0.07)), matAnodizedSlate);
  psArm.position.set(0, 0.285, -0.01);
  pipetteStandGroup.add(psBase, psPost, psArm);
  extraGroup.add(pipetteStandGroup);

  const micropipetteGroup = new THREE.Group();
  micropipetteGroup.position.set(0.45, 0.18, 1.09);
  const mpBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.011, 0.19, 14)), matWhitePtfe);
  mpBody.position.y = 0.04;
  const mpGrip = new THREE.Mesh(track(new THREE.CylinderGeometry(0.017, 0.016, 0.06, 14)), matAnodizedBlue);
  mpGrip.position.y = 0.105;
  const mpPlunger = new THREE.Mesh(track(new THREE.CylinderGeometry(0.009, 0.009, 0.036, 12)), matBrass);
  mpPlunger.position.y = 0.15;
  const mpTip = new THREE.Mesh(track(new THREE.ConeGeometry(0.008, 0.08, 12)), matAnodizedBlue);
  mpTip.rotation.x = Math.PI;
  mpTip.position.y = -0.095;
  micropipetteGroup.add(mpBody, mpGrip, mpPlunger, mpTip);
  extraGroup.add(micropipetteGroup);
  registerGrabbable('micropipette', micropipetteGroup, 'tool', {
    ru: 'Дозатор-микропипетка (100–1000 мкл)',
    mn: 'Микропипетка (100–1000 мкл)',
    en: 'Precision Micropipette',
  });
  registerGrabbable('pipette-stand', pipetteStandGroup, 'tool', {
    ru: 'Стойка для микропипеток',
    mn: 'Пипетка тогтоогч суурь',
    en: 'Micropipette Stand',
  });

  root.add(extraGroup);
  root.add(centerGroup);

  // Subtle glowing 3D ring halo highlighting hovered / held lab part
  const selectionHaloMesh = new THREE.Mesh(
    track(new THREE.RingGeometry(0.16, 0.195, 36)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  selectionHaloMesh.rotation.x = -Math.PI / 2;
  selectionHaloMesh.visible = false;
  selectionHaloMesh.userData.ignoreGrab = true;
  root.add(selectionHaloMesh);

  scene.add(root);

  const presets: Lab3DHandles['presets'] = {
    overview: {
      pos: new THREE.Vector3(0.0, 2.95, 6.25),
      target: new THREE.Vector3(0.0, 1.38, -0.05),
    },
    optics: {
      pos: new THREE.Vector3(-2.45, 1.72, 2.25),
      target: new THREE.Vector3(-3.15, 1.08, 0.05),
    },
    physics: {
      pos: new THREE.Vector3(-1.42, 2.02, 2.86),
      target: new THREE.Vector3(-1.38, 1.54, 0.08),
    },
    chemistry: {
      pos: new THREE.Vector3(1.18, 1.78, 2.52),
      target: new THREE.Vector3(1.22, 1.24, 0.06),
    },
    electro: {
      pos: new THREE.Vector3(2.38, 1.72, 2.3),
      target: new THREE.Vector3(3.12, 1.08, 0.08),
    },
    top: {
      pos: new THREE.Vector3(0, 6.15, 1.65),
      target: new THREE.Vector3(0, 0.88, 0),
    },
    shelf: {
      pos: new THREE.Vector3(0, 2.28, 2.85),
      target: new THREE.Vector3(0, 2.02, -1.1),
    },
  };

  return {
    root,
    benchY,
    grabbables,
    selectionHaloMesh,
    dynamometerSpring,
    dynamometerNeedleGroup,
    dynamometerHookGroup,
    primaryWeightBody,
    primaryWeightGroup,
    secondarySpringMesh,
    secondaryWeightGroup,
    couplingBadgeGroup,
    gravityArrow,
    elasticArrow,
    clickableWeightMesh: primaryWeightBody,
    pendulumArmGroup,
    balanceGroup: balGroup,
    balanceBeamGroup,
    calWeightMeshes,
    hookStackedWeights,
    balanceLeftPanWeights,
    chemGroup,
    erlenFlaskGroup,
    erlenmeyerLiquid,
    erlenmeyerLiquidMat,
    erlenmeyerMeniscus,
    erlenmeyerVortexMesh,
    stirBarMesh,
    buretteLiquid,
    buretteValveHandle,
    buretteDropMesh,
    hotplateTopMat,
    hotplateCoilMat,
    hotplateLedMat,
    roundFlaskGroup,
    roundFlaskLiquidMat,
    bunsenFlameOuter,
    bunsenFlameInner,
    bunsenFlameMat,
    bunsenPointLight,
    distillateDropMesh,
    droppedSampleMesh,
    droppedSampleMat,
    splashRingMesh,
    splashRingMat,
    reactionFlameGroup,
    reactionFlameOuterMat,
    reactionFlameInnerMat,
    precipitateInstanced,
    precipitateMat,
    bubbleInstanced,
    vaporInstanced,
    explosionGroup,
    explosionFlashCore,
    explosionFlashCoreMat,
    explosionFireballMesh,
    explosionFireballMat,
    explosionShockRingA,
    explosionShockRingAMat,
    explosionShockRingB,
    explosionShockRingBMat,
    explosionLight,
    explosionSparksInstanced,
    explosionSparksMat,
    explosionSmokeInstanced,
    explosionSmokeMat,
    explosionDropletsInstanced,
    explosionDropletsMat,
    updateHotplateLcd,
    updatePhLcd,
    updateOscilloscopeLcd,
    updateGeigerLcd,
    prismRotaryGroup,
    clickablePrismMesh,
    laserEmitterDotMat,
    laserIncidentBeam,
    laserIncidentMat,
    laserMonoBeam,
    laserMonoMat,
    laserMonoSpot,
    laserMonoSpotMat,
    dispersionRays,
    clickableSwitchMesh,
    knifeBladeGroup,
    ammeterNeedleGroup,
    bulbFilamentMat,
    bulbGlassMat,
    bulbPointLight,
    electroBubbleInstanced,
    updateElectroLcd,
    centrifugeRotorGroup,
    compassNeedleGroup,
    compassBodyGroup,
    circuitWireAnchorGroup,
    geigerBodyGroup,
    uraniumSampleGroup,
    clickableMicroscopeMesh,
    microscopeTurretGroup,
    clickableStopwatchMesh,
    updateStopwatchLcd,
    presets,
    dispose: () => {
      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {}
      });
    },
  };
}
