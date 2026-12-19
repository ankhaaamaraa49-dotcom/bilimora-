import * as THREE from 'three';
import {
  createBrushedMetalTexture,
  createDegreeDialTexture,
  createRadialShadowTexture,
} from './shiva3dShared.ts';

export interface Lab3DHandles {
  root: THREE.Group;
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
  balanceBeamGroup: THREE.Group;
  // Chemistry rig handles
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
  // Camera preset targets
  presets: Record<
    'overview' | 'physics' | 'chemistry' | 'top' | 'shelf',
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
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich dark phenolic laboratory slate
    const bg = ctx.createLinearGradient(0, 0, 1024, 512);
    bg.addColorStop(0, '#1B2432');
    bg.addColorStop(0.5, '#1F2937');
    bg.addColorStop(1, '#192230');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle matte stone speckle
    for (let i = 0; i < 1600; i++) {
      const px = (i * 197) % 1024;
      const py = (i * 113) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(px, py, 2, 2);
    }

    // Subtle radial optical spotlight pools under each apparatus zone
    const leftGlow = ctx.createRadialGradient(260, 260, 20, 260, 260, 270);
    leftGlow.addColorStop(0, 'rgba(59, 130, 246, 0.14)');
    leftGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = leftGlow;
    ctx.fillRect(0, 0, 512, 512);

    const rightGlow = ctx.createRadialGradient(760, 260, 20, 760, 260, 270);
    rightGlow.addColorStop(0, 'rgba(20, 184, 166, 0.14)');
    rightGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = rightGlow;
    ctx.fillRect(512, 0, 512, 512);

    // Precision millimeter grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1024; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= 1024; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    // Center brushed divider line
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.42)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(512, 22);
    ctx.lineTo(512, 490);
    ctx.stroke();
    ctx.setLineDash([]);

    // Technical stencil decals
    ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('ZONE A · PRECISION MECHANICS & DYNAMICS', 34, 482);
    ctx.fillText('ZONE B · ANALYTICAL & SYNTHETIC CHEMISTRY', 544, 482);

    ctx.strokeStyle = 'rgba(96, 165, 250, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 18, 478, 476);
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.28)';
    ctx.strokeRect(528, 18, 478, 476);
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
  isSoftwareGl: boolean
): Lab3DHandles {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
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
    track(new THREE.PlaneGeometry(8.4, 5.2)),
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
    track(new THREE.CircleGeometry(18, 64)),
    track(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.65, metalness: 0.14 }))
  );
  labFloor.rotation.x = -Math.PI / 2;
  labFloor.receiveShadow = !isSoftwareGl;
  root.add(labFloor);

  const benchY = 0.84;
  const benchTex = track(createBenchGridTexture(renderer));
  const benchGroup = new THREE.Group();

  // Main phenolic slate slab + beveled steel edge trim
  const slabMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.6, 0.095, 2.55)),
    track(new THREE.MeshStandardMaterial({ map: benchTex, roughness: 0.36, metalness: 0.16 }))
  );
  slabMesh.position.set(0, benchY - 0.0475, 0);
  slabMesh.receiveShadow = !isSoftwareGl;
  slabMesh.castShadow = !isSoftwareGl;
  benchGroup.add(slabMesh);

  // Front/Back/Side brushed aluminum bezel trims
  const trimFront = new THREE.Mesh(track(new THREE.BoxGeometry(5.66, 0.104, 0.036)), matChromeSteel);
  trimFront.position.set(0, benchY - 0.048, 1.28);
  const trimBack = trimFront.clone();
  trimBack.position.z = -1.28;
  const trimLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.104, 2.59)), matChromeSteel);
  trimLeft.position.set(-2.815, benchY - 0.048, 0);
  const trimRight = trimLeft.clone();
  trimRight.position.x = 2.815;
  benchGroup.add(trimFront, trimBack, trimLeft, trimRight);

  // Under-bench oak drawer cabinets (left & right pedestals) with aluminum handles
  [-1.75, 1.75].forEach((cx) => {
    const cab = new THREE.Mesh(track(new THREE.BoxGeometry(1.52, benchY - 0.16, 1.9)), matAnodizedSlate);
    cab.position.set(cx, (benchY - 0.16) / 2 + 0.06, -0.05);
    cab.castShadow = !isSoftwareGl;
    cab.receiveShadow = !isSoftwareGl;
    benchGroup.add(cab);

    // 3 drawer fronts + handles
    [0.22, 0.42, 0.62].forEach((dy) => {
      const face = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.165, 0.03)), matOak);
      face.position.set(cx, dy, 0.91);
      const handle = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.018, 0.035)), matChromeSteel);
      handle.position.set(cx, dy + 0.01, 0.94);
      benchGroup.add(face, handle);
    });
  });

  // Heavy grounded steel frame legs + leveling brass feet
  const legGeo = track(new THREE.CylinderGeometry(0.052, 0.046, benchY - 0.09, 18));
  const footGeo = track(new THREE.CylinderGeometry(0.075, 0.082, 0.042, 18));
  [
    [-2.58, -1.06],
    [2.58, -1.06],
    [-2.58, 1.06],
    [2.58, 1.06],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, matCastIron);
    leg.position.set(lx, (benchY - 0.09) / 2, lz);
    leg.castShadow = !isSoftwareGl;
    const foot = new THREE.Mesh(footGeo, matBrass);
    foot.position.set(lx, 0.021, lz);
    benchGroup.add(leg, foot);
  });

  // Rear Backsplash + Elevated Reagent Shelf with LED light bar
  const backsplash = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 0.24, 0.05)), matCastIron);
  backsplash.position.set(0, benchY + 0.12, -1.24);
  benchGroup.add(backsplash);

  const shelfBoard = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.042, 0.42)), matOak);
  shelfBoard.position.set(0, benchY + 1.02, -1.02);
  shelfBoard.castShadow = !isSoftwareGl;
  shelfBoard.receiveShadow = !isSoftwareGl;
  benchGroup.add(shelfBoard);

  // Subtle under-shelf LED light bar (warm scientific white)
  const shelfLedMat = track(
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  );
  const shelfLed = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.012, 0.04)), shelfLedMat);
  shelfLed.position.set(0, benchY + 0.995, -0.92);
  benchGroup.add(shelfLed);

  // Anodized steel shelf brackets (3 vertical pillars)
  [-1.95, 0, 1.95].forEach((bx) => {
    const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 1.06, 0.06)), matCastIron);
    pillar.position.set(bx, benchY + 0.53, -1.19);
    const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.036, 0.36)), matChromeSteel);
    arm.position.set(bx, benchY + 0.99, -1.02);
    benchGroup.add(pillar, arm);
  });

  // Rear Guardrail bar on shelf
  const shelfRail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.008, 4.18, 12)), matBrass);
  shelfRail.rotation.z = Math.PI / 2;
  shelfRail.position.set(0, benchY + 1.12, -0.82);
  benchGroup.add(shelfRail);

  // 5 Detailed Reagent Bottles on Elevated Shelf (H2O, HCl, NaOH, CuSO4, NH3)
  const bottles = [
    { x: -1.42, formula: 'H₂O', sub: 'DISTILLED', color: 0xbae6fd, capHex: 0x2563eb, amber: false, fill: 0.78 },
    { x: -0.72, formula: 'HCl', sub: '1.0 M ACID', color: 0xfef3c7, capHex: 0xdc2626, amber: true, fill: 0.65 },
    { x: 0.0, formula: 'NaOH', sub: '1.0 M BASE', color: 0xe2e8f0, capHex: 0x7c3aed, amber: false, fill: 0.72 },
    { x: 0.72, formula: 'CuSO₄', sub: '0.5 M AQ', color: 0x0284c7, capHex: 0x0ea5e9, amber: false, fill: 0.84 },
    { x: 1.42, formula: 'NH₃', sub: '25% SOLN', color: 0xf1f5f9, capHex: 0x10b981, amber: true, fill: 0.58 },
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
    bg.position.set(b.x, benchY + 1.041, -1.01);

    const body = new THREE.Mesh(bottleGeo, b.amber ? matAmberGlass : matGlass);
    body.castShadow = !isSoftwareGl;
    body.renderOrder = 4;
    bg.add(body);

    const liqH = 0.20 * b.fill;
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

    // Front chemical formula label curved slightly onto bottle
    const lblTex = track(createBottleLabelTexture(renderer, b.formula, b.sub, `#${b.capHex.toString(16).padStart(6, '0')}`));
    const lbl = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.098, 0.098, 0.14, 24, 1, true, -0.95, 1.9)),
      track(new THREE.MeshStandardMaterial({ map: lblTex, roughness: 0.85, metalness: 0.0 }))
    );
    lbl.position.y = 0.125;
    lbl.renderOrder = 5;
    bg.add(lbl);

    benchGroup.add(bg);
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
      // Mini calibration weights on left pan
      const miniW1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.036, 14)), matBrass);
      miniW1.position.set(-0.016, -0.179, 0);
      const miniW2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 0.024, 14)), matBrass);
      miniW2.position.set(0.02, -0.185, 0.01);
      panHanger.add(miniW1, miniW2);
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

  // --- Oak Calibration Mass Rack (Front Center-Left) ---
  const trayGroup = new THREE.Group();
  trayGroup.position.set(0.18, 0, 0.72);
  const oakTray = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.045, 0.24)), matOak);
  oakTray.position.y = 0.0225;
  oakTray.castShadow = !isSoftwareGl;
  trayGroup.add(oakTray);

  [
    { x: -0.22, r: 0.028, h: 0.048 },
    { x: -0.075, r: 0.036, h: 0.064 },
    { x: 0.08, r: 0.044, h: 0.082 },
    { x: 0.24, r: 0.054, h: 0.104 },
  ].forEach((w) => {
    const pocket = new THREE.Mesh(track(new THREE.CylinderGeometry(w.r + 0.008, w.r + 0.008, 0.006, 18)), matCastIron);
    pocket.position.set(w.x, 0.046, 0);
    const cyl = new THREE.Mesh(track(new THREE.CylinderGeometry(w.r, w.r * 1.04, w.h, 24)), matBrass);
    cyl.position.set(w.x, 0.046 + w.h / 2, 0);
    cyl.castShadow = !isSoftwareGl;
    const knob = new THREE.Mesh(track(new THREE.CylinderGeometry(0.013, 0.01, 0.022, 14)), matBrass);
    knob.position.set(w.x, 0.046 + w.h + 0.011, 0);
    trayGroup.add(pocket, cyl, knob);
  });
  physGroup.add(trayGroup);

  root.add(physGroup);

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

  // --- Erlenmeyer Conical Flask 250 mL ---
  const erlenBaseY = 0.128;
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
  erlenOuter.position.set(0, erlenBaseY, -0.02);
  erlenOuter.renderOrder = 4;
  stirrerGroup.add(erlenOuter);

  const erlenMarksTex = track(createFlaskGradTexture(renderer, ['50 ml', '100 ml', '150 ml', '250 ml']));
  const erlenMarks = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.106, 0.152, 0.17, 28, 1, true)),
    track(new THREE.MeshBasicMaterial({ map: erlenMarksTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }))
  );
  erlenMarks.position.set(0, erlenBaseY + 0.11, -0.02);
  erlenMarks.renderOrder = 5;
  stirrerGroup.add(erlenMarks);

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
  erlenmeyerLiquid.position.set(0, erlenBaseY + 0.092, -0.02);
  erlenmeyerLiquid.renderOrder = 2;
  stirrerGroup.add(erlenmeyerLiquid);

  const erlenmeyerMeniscus = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.102, 0.0045, 10, 36)),
    erlenmeyerLiquidMat
  );
  erlenmeyerMeniscus.rotation.x = Math.PI / 2;
  erlenmeyerMeniscus.position.set(0, erlenBaseY + 0.184, -0.02);
  stirrerGroup.add(erlenmeyerMeniscus);

  // Inner spinning vortex depression cone
  const erlenmeyerVortexMesh = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.052, 0.075, 24, 1, true)),
    track(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }))
  );
  erlenmeyerVortexMesh.rotation.x = Math.PI;
  erlenmeyerVortexMesh.position.set(0, erlenBaseY + 0.145, -0.02);
  stirrerGroup.add(erlenmeyerVortexMesh);

  // PTFE Magnetic Stir Bar
  const stirBarMesh = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.015, 0.074, 8, 16)), matWhitePtfe);
  stirBarMesh.rotation.z = Math.PI / 2;
  stirBarMesh.position.set(0, erlenBaseY + 0.018, -0.02);
  stirBarMesh.renderOrder = 1;
  stirrerGroup.add(stirBarMesh);

  // Element-Drop Interactive FX (Chunk, Splash Ring, Reaction Flame, Precipitate)
  const droppedSampleMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.25, metalness: 0.85, emissive: 0x000000 })
  );
  const droppedSampleMesh = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.032, 0)), droppedSampleMat);
  droppedSampleMesh.position.set(0, 0.9, -0.02);
  droppedSampleMesh.visible = false;
  stirrerGroup.add(droppedSampleMesh);

  const splashRingMat = track(
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })
  );
  const splashRingMesh = new THREE.Mesh(track(new THREE.RingGeometry(0.02, 0.045, 28)), splashRingMat);
  splashRingMesh.rotation.x = -Math.PI / 2;
  splashRingMesh.position.set(0, erlenBaseY + 0.19, -0.02);
  splashRingMesh.visible = false;
  stirrerGroup.add(splashRingMesh);

  const reactionFlameGroup = new THREE.Group();
  reactionFlameGroup.position.set(0, erlenBaseY + 0.2, -0.02);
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
  const rfInner = new THREE.Mesh(track(new THREE.ConeGeometry(0.032, 0.15, 14)), reactionFlameInnerMat);
  rfInner.position.y = 0.08;
  reactionFlameGroup.add(rfOuter, rfInner);
  reactionFlameGroup.visible = false;
  stirrerGroup.add(reactionFlameGroup);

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
  stirrerGroup.add(precipitateInstanced);

  // --- Virtual Chemical Explosion FX Rig (Flash, Fireball, Shockwaves, Sparks, Smoke, Droplets) ---
  const explosionGroup = new THREE.Group();
  explosionGroup.position.set(0, erlenBaseY + 0.24, -0.02);
  explosionGroup.visible = false;
  stirrerGroup.add(explosionGroup);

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
  explosionGroup.add(explosionDropletsInstanced);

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

  // --- Distillation Rig: Bunsen Burner + Tripod + Wire Gauze + Round-Bottom Flask + Liebig Condenser ---
  const distGroup = new THREE.Group();
  distGroup.position.set(0.46, 0, -0.26);

  // Tripod Ring + 3 angled legs + Ceramic wire gauze pad
  const tripodRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.17, 0.012, 12, 28)), matCastIron);
  tripodRing.rotation.x = Math.PI / 2;
  tripodRing.position.y = 0.25;
  distGroup.add(tripodRing);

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
  distGroup.add(wireGauze, ceramicCenter);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.0095, 0.0095, 0.27, 10)), matCastIron);
    leg.position.set(Math.cos(a) * 0.175, 0.125, Math.sin(a) * 0.175);
    leg.rotation.z = -Math.cos(a) * 0.14;
    leg.rotation.x = Math.sin(a) * 0.14;
    distGroup.add(leg);
  }

  // Detailed Bunsen Burner under Tripod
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
  distGroup.add(bunsenBase, bunsenAirCollar, bunsenBarrel, gasHose);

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
  const bunsenFlameInner = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.013, 0.048, 12)),
    track(new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false }))
  );
  bunsenFlameInner.position.y = 0.19;
  const bunsenPointLight = new THREE.PointLight(0x38bdf8, 0.8, 1.4, 2);
  bunsenPointLight.position.y = 0.22;
  distGroup.add(bunsenFlameOuter, bunsenFlameInner, bunsenPointLight);

  // Round-Bottom Boiling Flask seated cleanly on wire gauze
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
  roundOuter.position.y = 0.265;
  roundOuter.renderOrder = 4;
  distGroup.add(roundOuter);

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
  roundLiquid.position.y = 0.415;
  roundLiquid.renderOrder = 2;
  distGroup.add(roundLiquid);

  // Ground-glass rubber stopper + bent distillation vapor tube
  const roundStopper = new THREE.Mesh(track(new THREE.CylinderGeometry(0.044, 0.035, 0.065, 16)), matRubber);
  roundStopper.position.y = 0.74;
  distGroup.add(roundStopper);

  const vaporCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.74, 0),
    new THREE.Vector3(0, 0.88, 0),
    new THREE.Vector3(0.09, 0.90, 0.06),
    new THREE.Vector3(0.24, 0.82, 0.16),
  ]);
  const vaporElbow = new THREE.Mesh(track(new THREE.TubeGeometry(vaporCurve, 22, 0.014, 12, false)), matGlass);
  vaporElbow.renderOrder = 4;
  distGroup.add(vaporElbow);

  // Sloping Liebig Condenser Assembly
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
  // Inlet/Outlet glass nipples
  const nipple1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 10)), matGlass);
  nipple1.rotation.z = Math.PI / 2;
  nipple1.position.set(0.04, 0.16, 0);
  const nipple2 = nipple1.clone();
  nipple2.position.set(0.04, -0.16, 0);
  condenserGroup.add(outerJacket, innerTube, coolantLiq, nipple1, nipple2);
  distGroup.add(condenserGroup);

  // Collection Beaker receiving clear distillate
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

  const distillateDropMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.009, 10, 10)),
    track(new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85 }))
  );
  distillateDropMesh.position.set(0.61, 0.46, 0.41);
  distGroup.add(distillateDropMesh);

  chemGroup.add(distGroup);

  // --- Digital pH Meter Console + Articulated Probe dipped into Erlenmeyer ---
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
  updatePhLcd(7.0, 'Нейтральная');

  const phScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.22, 0.105)),
    track(new THREE.MeshBasicMaterial({ map: phLcdTex }))
  );
  phScreen.position.set(0, 0.095, 0.174);
  phScreen.rotation.x = -0.35;
  phGroup.add(phScreen);

  // Flexible gooseneck cable arm reaching into Erlenmeyer flask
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

  // --- 100 mL Tall Graduated Measuring Cylinder (Front Left of Chem) ---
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

  // --- Tall 400 mL Beaker + Glass Stirring Rod ---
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
  const glassRod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.007, 0.007, 0.39, 10)), matGlass);
  glassRod.position.set(0.035, 0.2, 0);
  glassRod.rotation.z = -0.24;
  beakerGroup.add(beakerGlass, beakerRim, beakerLiquid, glassRod);
  chemGroup.add(beakerGroup);

  // --- 6-Tube Oak & Brass Test Tube Rack (Front Right) ---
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
    const tubeGlass = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.026, 0.27, 8, 16)), matGlass);
    tubeGlass.position.set(tx, 0.185, 0);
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
    tubeLiq.position.set(tx, 0.075 + h * 0.5, 0);
    tubeLiq.renderOrder = 2;
    rackGroup.add(tubeGlass, tubeLiq);
    if (t.cork) {
      const cork = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.027, 0.021, 0.042, 14)),
        track(new THREE.MeshStandardMaterial({ color: 0xb08968, roughness: 0.92 }))
      );
      cork.position.set(tx, 0.34, 0);
      rackGroup.add(cork);
    }
  });
  chemGroup.add(rackGroup);

  // --- Instanced 3D Gas Bubbles (96) & Rising Vapor Plumes (44) ---
  const bubbleCount = 96;
  const bubbleInstanced = new THREE.InstancedMesh(
    track(new THREE.SphereGeometry(0.0085, 8, 8)),
    track(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.78 })),
    bubbleCount
  );
  bubbleInstanced.frustumCulled = false;
  chemGroup.add(bubbleInstanced);

  const vaporCount = 44;
  const vaporInstanced = new THREE.InstancedMesh(
    track(new THREE.SphereGeometry(0.026, 8, 8)),
    track(new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.22, depthWrite: false })),
    vaporCount
  );
  vaporInstanced.frustumCulled = false;
  chemGroup.add(vaporInstanced);

  root.add(chemGroup);
  scene.add(root);

  const presets: Lab3DHandles['presets'] = {
    overview: {
      pos: new THREE.Vector3(0.05, 2.52, 4.78),
      target: new THREE.Vector3(-0.02, 1.46, -0.05),
    },
    physics: {
      pos: new THREE.Vector3(-1.42, 2.02, 2.86),
      target: new THREE.Vector3(-1.38, 1.54, 0.08),
    },
    chemistry: {
      pos: new THREE.Vector3(1.18, 1.78, 2.52),
      target: new THREE.Vector3(1.22, 1.24, 0.06),
    },
    top: {
      pos: new THREE.Vector3(0, 4.85, 1.35),
      target: new THREE.Vector3(0, 0.88, 0),
    },
    shelf: {
      pos: new THREE.Vector3(0, 2.24, 2.15),
      target: new THREE.Vector3(0, 2.02, -1.0),
    },
  };

  return {
    root,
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
    balanceBeamGroup,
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
