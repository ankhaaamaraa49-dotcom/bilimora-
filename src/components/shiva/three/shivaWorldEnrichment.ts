import * as THREE from 'three';
import type { ShivaSeason } from '../../../types/shiva.ts';
import { groundHeightAt, STUMP_POSITION } from '../../../simulation/shivaWorldData.ts';

export interface WorldEnrichmentOptions {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  barkTex: THREE.Texture;
  stoneTex: THREE.Texture;
  glowSpriteTex: THREE.Texture;
  bridgeCenterX: number;
  bridgeZ: number;
}

export interface WorldEnrichmentHandle {
  update: (elapsed: number, delta: number, season: ShivaSeason, nightGlow: number) => void;
}

function riverXAt(z: number): number {
  return 2.5 * Math.sin(z * 0.18) + 4.8;
}

function createBirchBarkTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#E7E5E4';
    ctx.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 256; y += 6) {
      const shade = 218 + ((y * 17) % 28);
      ctx.fillStyle = `rgb(${shade},${shade - 3},${shade - 6})`;
      ctx.fillRect(0, y, 128, 4);
    }
    // Characteristic dark horizontal birch lenticels and fissures
    ctx.fillStyle = '#292524';
    for (let i = 0; i < 42; i++) {
      const x = (i * 47) % 116;
      const y = (i * 23) % 248;
      const w = 10 + (i % 5) * 6;
      const h = 2 + (i % 3);
      ctx.globalAlpha = 0.55 + (i % 4) * 0.11;
      ctx.fillRect(x, y, w, h);
    }
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 8; i++) {
      ctx.fillRect((i * 31) % 100, 210 + (i % 4) * 10, 18, 12);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createWaterfallFoamTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#E0F2FE');
    grad.addColorStop(0.5, '#7DD3FC');
    grad.addColorStop(1, '#F0F9FF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 38; i++) {
      const x = (i * 29) % 122;
      const y = (i * 41) % 256;
      const h = 24 + (i % 5) * 14;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.78)' : 'rgba(186,230,253,0.6)';
      ctx.fillRect(x, y, 4 + (i % 4) * 2, h);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function buildWorldEnrichment(opts: WorldEnrichmentOptions): WorldEnrichmentHandle {
  const { scene, renderer, barkTex, stoneTex, glowSpriteTex, bridgeCenterX, bridgeZ } = opts;
  const root = new THREE.Group();
  root.name = 'shiva_world_enrichment';
  scene.add(root);

  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();

  // 1. DISTANT ALPINE MOUNTAIN RING (encircling horizon)
  const peakCount = 22;
  const peakMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    map: stoneTex,
    roughness: 0.9,
    metalness: 0.06,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: '#F1F5F9',
    roughness: 0.62,
    metalness: 0.04,
  });
  const peakGeo = new THREE.ConeGeometry(8.5, 18, 7);
  const capGeo = new THREE.ConeGeometry(4.1, 7.6, 7);
  const peakInst = new THREE.InstancedMesh(peakGeo, peakMat, peakCount);
  const capInst = new THREE.InstancedMesh(capGeo, snowCapMat, peakCount);

  for (let i = 0; i < peakCount; i++) {
    const ang = (i / peakCount) * Math.PI * 2 + (i % 2) * 0.08;
    const rad = 43 + ((i * 7) % 10);
    const px = Math.cos(ang) * rad;
    const pz = Math.sin(ang) * rad;
    const scX = 0.95 + ((i * 11) % 60) / 100;
    const scY = 0.68 + ((i * 17) % 75) / 100;
    const scZ = 0.95 + ((i * 13) % 50) / 100;
    const baseY = Math.max(-1.0, groundHeightAt(px * 0.72, pz * 0.72) - 2.6);

    dummy.position.set(px, baseY + 7.5 * scY, pz);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.set(scX, scY, scZ);
    dummy.updateMatrix();
    peakInst.setMatrixAt(i, dummy.matrix);
    tmpCol.set(i % 2 === 0 ? '#64748B' : '#475569').offsetHSL(0, 0, (i % 3) * 0.03);
    peakInst.setColorAt(i, tmpCol);

    dummy.position.set(px, baseY + 13.0 * scY, pz);
    dummy.scale.set(scX * 0.92, scY * 0.88, scZ * 0.92);
    dummy.updateMatrix();
    capInst.setMatrixAt(i, dummy.matrix);
  }
  peakInst.instanceMatrix.needsUpdate = true;
  if (peakInst.instanceColor) peakInst.instanceColor.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  root.add(peakInst, capInst);

  // 2. NORTHERN CLIFF WATERFALL & ANIMATED SPRAY MIST
  const wfZ = -22.5;
  const wfX = riverXAt(wfZ);
  const wfBaseY = Math.max(-0.2, groundHeightAt(wfX, wfZ));
  const wfGroup = new THREE.Group();
  wfGroup.position.set(wfX, wfBaseY, wfZ);

  const cliffMat = new THREE.MeshStandardMaterial({
    color: '#64748B',
    map: stoneTex,
    roughness: 0.92,
    metalness: 0.08,
  });
  [
    { p: [-2.2, 2.8, -1.2], s: [1.5, 2.2, 1.35] },
    { p: [2.2, 2.6, -1.1], s: [1.45, 2.1, 1.3] },
    { p: [0, 3.3, -2.5], s: [2.5, 2.45, 1.4] },
    { p: [-1.1, 1.2, -0.5], s: [0.95, 1.1, 0.9] },
    { p: [1.15, 1.15, -0.4], s: [0.9, 1.05, 0.85] },
  ].forEach((rk) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 1), cliffMat);
    m.position.set(rk.p[0], rk.p[1], rk.p[2]);
    m.scale.set(rk.s[0], rk.s[1], rk.s[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    wfGroup.add(m);
  });

  const wfFoamTex = createWaterfallFoamTexture(renderer);
  const wfMat = new THREE.MeshStandardMaterial({
    map: wfFoamTex,
    color: '#BAE6FD',
    emissive: new THREE.Color('#0284C7'),
    emissiveIntensity: 0.25,
    roughness: 0.14,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const fallSheet = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 5.8, 4, 8), wfMat);
  fallSheet.position.set(0, 2.75, -0.2);
  fallSheet.rotation.x = -0.14;
  wfGroup.add(fallSheet);

  const plungeFoam = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 1.75, 24),
    new THREE.MeshBasicMaterial({
      color: '#F0F9FF',
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
    })
  );
  plungeFoam.rotation.x = -Math.PI / 2;
  plungeFoam.position.set(0, 0.06, 0.72);
  wfGroup.add(plungeFoam);

  const mistCount = 54;
  const mistPos = new Float32Array(mistCount * 3);
  const mistSeeds = new Float32Array(mistCount);
  for (let i = 0; i < mistCount; i++) {
    mistSeeds[i] = i / mistCount;
    mistPos[i * 3] = (Math.sin(i * 4.3) * 1.15);
    mistPos[i * 3 + 1] = 0.2 + mistSeeds[i] * 2.1;
    mistPos[i * 3 + 2] = 0.55 + (Math.cos(i * 3.7) * 0.65);
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  const mistPoints = new THREE.Points(
    mistGeo,
    new THREE.PointsMaterial({
      color: '#F0F9FF',
      size: 0.72,
      map: glowSpriteTex,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    })
  );
  wfGroup.add(mistPoints);
  root.add(wfGroup);

  // 3. MIXED FOREST — WHITE BIRCH GROVES (InstancedMesh)
  const birchBarkTex = createBirchBarkTexture(renderer);
  const birchCount = 44;
  const birchTrunkGeo = new THREE.CylinderGeometry(0.065, 0.14, 2.75, 9);
  const birchTrunkMat = new THREE.MeshStandardMaterial({
    map: birchBarkTex,
    color: '#FFFFFF',
    roughness: 0.82,
  });
  const birchCrownGeo = new THREE.IcosahedronGeometry(0.95, 1);
  const birchCrownMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.74,
  });
  const birchTrunkInst = new THREE.InstancedMesh(birchTrunkGeo, birchTrunkMat, birchCount);
  const birchCrownA = new THREE.InstancedMesh(birchCrownGeo, birchCrownMat, birchCount);
  const birchCrownB = new THREE.InstancedMesh(birchCrownGeo, birchCrownMat, birchCount);
  const birchMeta: Array<{ tint: number }> = [];

  let birchPlaced = 0;
  for (let i = 0; birchPlaced < birchCount && i < 360; i++) {
    const ang = i * 2.39996 + 1.1;
    const rad = 7.2 + ((i * 23) % 24);
    const bx = Math.cos(ang) * rad;
    const bz = Math.sin(ang) * rad;
    const by = groundHeightAt(bx, bz);
    if (by < 0.08 || by > 2.2) continue;
    if (Math.abs(bx - riverXAt(bz)) < 2.6) continue;
    if (Math.hypot(bx - STUMP_POSITION.x, bz - STUMP_POSITION.z) < 4.6) continue;
    if (Math.hypot(bx - bridgeCenterX, bz - bridgeZ) < 3.6) continue;
    if (Math.hypot(bx - -14.5, bz - -11.5) < 4.0) continue; // Keep ruins clear

    const sc = 0.82 + ((i * 17) % 38) / 100;
    dummy.position.set(bx, by + 1.32 * sc, bz);
    dummy.rotation.set(((i % 3) - 1) * 0.04, i * 0.8, ((i % 5) - 2) * 0.025);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    birchTrunkInst.setMatrixAt(birchPlaced, dummy.matrix);

    dummy.position.set(bx, by + 2.75 * sc, bz);
    dummy.scale.set(sc * 1.1, sc * 1.05, sc * 1.05);
    dummy.updateMatrix();
    birchCrownA.setMatrixAt(birchPlaced, dummy.matrix);

    dummy.position.set(bx + 0.34 * sc, by + 2.35 * sc, bz - 0.22 * sc);
    dummy.scale.set(sc * 0.78, sc * 0.74, sc * 0.78);
    dummy.updateMatrix();
    birchCrownB.setMatrixAt(birchPlaced, dummy.matrix);

    birchMeta.push({ tint: (i % 7) * 0.03 });
    birchPlaced++;
  }
  [birchTrunkInst, birchCrownA, birchCrownB].forEach((inst) => {
    inst.count = birchPlaced;
    inst.castShadow = true;
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    root.add(inst);
  });

  // 4. ANCIENT STONE ARCH RUINS / OBSERVATORY CAIRN (west ridge)
  const ruinsX = -14.5;
  const ruinsZ = -11.5;
  const ruinsY = groundHeightAt(ruinsX, ruinsZ);
  const ruinsGroup = new THREE.Group();
  ruinsGroup.position.set(ruinsX, ruinsY - 0.08, ruinsZ);
  const ruinStoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: '#94A3B8',
    roughness: 0.9,
    metalness: 0.08,
  });
  const runeGlowMat = new THREE.MeshStandardMaterial({
    color: '#38BDF8',
    emissive: new THREE.Color('#0EA5E9'),
    emissiveIntensity: 0.4,
    roughness: 0.22,
    metalness: 0.35,
  });

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.95, 0.26, 12), ruinStoneMat);
  dais.position.y = 0.13;
  dais.receiveShadow = true;
  ruinsGroup.add(dais);

  [-1.35, 1.35].forEach((sx, idx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.85, 0.64), ruinStoneMat);
    pillar.position.set(sx, 1.52, 0);
    pillar.rotation.z = idx === 0 ? 0.03 : -0.02;
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    ruinsGroup.add(pillar);
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.56, 0.88), ruinStoneMat);
  lintel.position.set(0, 3.05, 0);
  lintel.rotation.z = 0.01;
  lintel.castShadow = true;
  ruinsGroup.add(lintel);

  const runeRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 8, 32), runeGlowMat);
  runeRing.position.set(0, 1.72, 0);
  ruinsGroup.add(runeRing);

  const altar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 0.72, 8), ruinStoneMat);
  altar.position.set(0, 0.52, 1.05);
  altar.castShadow = true;
  ruinsGroup.add(altar);

  const relicOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), runeGlowMat);
  relicOrb.position.set(0, 1.12, 1.05);
  ruinsGroup.add(relicOrb);

  // Standing companion monoliths around the dais
  [
    [-2.5, 1.4, 1.35],
    [2.6, 1.2, 1.05],
    [-2.2, -1.7, 1.6],
    [2.3, -1.8, 0.92],
  ].forEach(([mx, mz, mh], idx) => {
    const stone = new THREE.Mesh(new THREE.BoxGeometry(0.42, mh, 0.34), ruinStoneMat);
    stone.position.set(mx, mh * 0.45, mz);
    stone.rotation.set(0.06 * (idx % 2 ? 1 : -1), idx * 0.8, 0.08 * (idx % 2 ? -1 : 1));
    stone.castShadow = true;
    ruinsGroup.add(stone);
  });
  root.add(ruinsGroup);

  // 5. LAKE WOODEN PIER & BOBBING ROWBOAT
  const pierGroup = new THREE.Group();
  const pierX = 2.6;
  const pierZ = 4.6;
  pierGroup.position.set(pierX, -0.02, pierZ);
  const pierWoodMat = new THREE.MeshStandardMaterial({
    map: barkTex,
    color: '#A16207',
    roughness: 0.86,
  });
  const pierDarkMat = new THREE.MeshStandardMaterial({
    color: '#5C3A21',
    roughness: 0.92,
  });
  for (let p = 0; p < 10; p++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 1.28), pierWoodMat);
    plank.position.set(p * 0.28, 0.14, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    pierGroup.add(plank);
  }
  [0.2, 1.25, 2.35].forEach((px) => {
    [-0.58, 0.58].forEach((pz) => {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.072, 0.95, 8), pierDarkMat);
      piling.position.set(px, -0.14, pz);
      piling.castShadow = true;
      pierGroup.add(piling);
    });
  });
  const pierLanternGlass = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.085, 0),
    new THREE.MeshStandardMaterial({
      color: '#FEF3C7',
      emissive: new THREE.Color('#F59E0B'),
      emissiveIntensity: 0.35,
      roughness: 0.2,
    })
  );
  pierLanternGlass.position.set(2.35, 0.44, 0.58);
  pierGroup.add(pierLanternGlass);
  root.add(pierGroup);

  // Wooden rowboat gently bobbing next to the pier
  const boatGroup = new THREE.Group();
  boatGroup.position.set(5.4, -0.06, 6.25);
  boatGroup.rotation.y = 0.42;
  const hullGeo = new THREE.CylinderGeometry(0.46, 0.32, 1.65, 10, 1, false, 0, Math.PI);
  hullGeo.rotateZ(Math.PI / 2);
  hullGeo.rotateX(Math.PI);
  const hull = new THREE.Mesh(hullGeo, pierWoodMat);
  hull.scale.set(1.0, 0.72, 0.95);
  hull.castShadow = true;
  boatGroup.add(hull);
  [-0.36, 0.28].forEach((sx) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.72), pierDarkMat);
    bench.position.set(sx, 0.04, 0);
    boatGroup.add(bench);
  });
  [-0.34, 0.34].forEach((oz) => {
    const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.15, 6), pierDarkMat);
    oar.rotation.z = Math.PI / 2;
    oar.rotation.y = oz > 0 ? 0.22 : -0.22;
    oar.position.set(-0.08, 0.09, oz);
    boatGroup.add(oar);
  });
  root.add(boatGroup);

  // 6. SWIMMING TROUT / KOI IN THE LAKE
  const fishEntries: Array<{ group: THREE.Group; phase: number; rad: number; speed: number }> = [];
  const fishColors = ['#F97316', '#F8FAFC', '#F59E0B', '#EF4444', '#E0F2FE'];
  fishColors.forEach((hex, idx) => {
    const fg = new THREE.Group();
    const fMat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.32, metalness: 0.15 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), fMat);
    body.scale.set(0.75, 0.55, 1.9);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 4), fMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.z = -0.17;
    fg.add(body, tail);
    root.add(fg);
    fishEntries.push({
      group: fg,
      phase: (idx / fishColors.length) * Math.PI * 2,
      rad: 1.45 + (idx % 3) * 0.72,
      speed: 0.32 + (idx % 2) * 0.14,
    });
  });

  // 7. WILDFLOWERS, FERNS, SHRUBS & MOSSY FALLEN LOGS
  const flowerCount = 135;
  const stemGeo = new THREE.CylinderGeometry(0.012, 0.016, 0.24, 5);
  const blossomGeo = new THREE.DodecahedronGeometry(0.078, 0);
  const stemInst = new THREE.InstancedMesh(
    stemGeo,
    new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.85 }),
    flowerCount
  );
  const blossomInst = new THREE.InstancedMesh(
    blossomGeo,
    new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.6 }),
    flowerCount
  );
  const flowerPalette = ['#F472B6', '#FACC15', '#60A5FA', '#FB7185', '#FFFFFF', '#C084FC'];
  let flowerPlaced = 0;
  for (let i = 0; flowerPlaced < flowerCount && i < 420; i++) {
    const ang = i * 2.39996 + 0.22;
    const rad = 2.6 + ((i * 19) % 180) / 10;
    const fx = Math.cos(ang) * rad;
    const fz = Math.sin(ang) * rad;
    const fy = groundHeightAt(fx, fz);
    if (fy < 0.08 || fy > 1.75 || Math.abs(fx - riverXAt(fz)) < 2.1) continue;
    const sc = 0.78 + ((i * 7) % 45) / 100;
    dummy.position.set(fx, fy + 0.1 * sc, fz);
    dummy.rotation.set(0, i * 1.3, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    stemInst.setMatrixAt(flowerPlaced, dummy.matrix);

    dummy.position.set(fx, fy + 0.23 * sc, fz);
    dummy.scale.set(sc * 1.1, sc * 0.7, sc * 1.1);
    dummy.updateMatrix();
    blossomInst.setMatrixAt(flowerPlaced, dummy.matrix);
    tmpCol.set(flowerPalette[i % flowerPalette.length]);
    blossomInst.setColorAt(flowerPlaced, tmpCol);
    flowerPlaced++;
  }
  stemInst.count = flowerPlaced;
  blossomInst.count = flowerPlaced;
  stemInst.instanceMatrix.needsUpdate = true;
  blossomInst.instanceMatrix.needsUpdate = true;
  if (blossomInst.instanceColor) blossomInst.instanceColor.needsUpdate = true;
  root.add(stemInst, blossomInst);

  // Forest Fern Rosettes & Berry Shrubs
  const shrubCount = 42;
  const shrubInst = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.42, 1),
    new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.82 }),
    shrubCount
  );
  let shrubPlaced = 0;
  for (let i = 0; shrubPlaced < shrubCount && i < 260; i++) {
    const ang = i * 2.39996 + 2.0;
    const rad = 5.4 + ((i * 29) % 210) / 10;
    const sx = Math.cos(ang) * rad;
    const sz = Math.sin(ang) * rad;
    const sy = groundHeightAt(sx, sz);
    if (sy < 0.04 || sy > 2.0 || Math.abs(sx - riverXAt(sz)) < 2.2) continue;
    const sc = 0.72 + ((i * 11) % 55) / 100;
    dummy.position.set(sx, sy + 0.24 * sc, sz);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.set(sc * 1.25, sc * 0.78, sc * 1.15);
    dummy.updateMatrix();
    shrubInst.setMatrixAt(shrubPlaced, dummy.matrix);
    tmpCol.set(i % 2 === 0 ? '#166534' : '#15803D').offsetHSL(0, 0, (i % 4) * 0.03);
    shrubInst.setColorAt(shrubPlaced, tmpCol);
    shrubPlaced++;
  }
  shrubInst.count = shrubPlaced;
  shrubInst.castShadow = true;
  shrubInst.instanceMatrix.needsUpdate = true;
  if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
  root.add(shrubInst);

  // Mossy Fallen Logs
  const logMat = new THREE.MeshStandardMaterial({ map: barkTex, color: '#78350F', roughness: 0.92 });
  const mossMat = new THREE.MeshStandardMaterial({ color: '#3F6212', roughness: 0.9 });
  [
    [-8.5, 4.2, 0.45],
    [-11.2, -2.5, -0.7],
    [11.4, -4.6, 1.1],
    [10.2, 8.8, -0.3],
    [-4.8, 12.6, 0.85],
    [1.8, -14.2, -0.4],
  ].forEach(([lx, lz, rot]) => {
    const ly = groundHeightAt(lx, lz);
    const lg = new THREE.Group();
    lg.position.set(lx, ly + 0.16, lz);
    lg.rotation.y = rot;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.25, 10), logMat);
    log.rotation.z = Math.PI / 2;
    log.castShadow = true;
    lg.add(log);
    const moss = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.26), mossMat);
    moss.position.set(0.15, 0.14, 0);
    lg.add(moss);
    root.add(lg);
  });

  // 8. ANIMATED WHITEWATER RIVER FOAM STREAKS
  const foamCount = 24;
  const foamMat = new THREE.MeshBasicMaterial({
    color: '#F0F9FF',
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
  });
  const foamStreaks: Array<{ mesh: THREE.Mesh; offset: number; lane: number }> = [];
  const foamGeo = new THREE.PlaneGeometry(0.28, 1.45);
  for (let i = 0; i < foamCount; i++) {
    const mesh = new THREE.Mesh(foamGeo, foamMat);
    mesh.rotation.x = -Math.PI / 2;
    root.add(mesh);
    foamStreaks.push({
      mesh,
      offset: (i / foamCount) * 48 - 22,
      lane: ((i % 3) - 1) * 0.45,
    });
  }

  // 9. DISTANT SOARING MOUNTAIN BIRDS
  const birdMat = new THREE.MeshBasicMaterial({ color: '#1E293B', side: THREE.DoubleSide });
  const soarBirds: Array<{ group: THREE.Group; lWing: THREE.Mesh; rWing: THREE.Mesh; ang: number; rad: number; h: number; spd: number }> = [];
  const wingGeo = new THREE.PlaneGeometry(0.55, 0.16);
  for (let i = 0; i < 7; i++) {
    const bg = new THREE.Group();
    const lWing = new THREE.Mesh(wingGeo, birdMat);
    lWing.rotation.x = -Math.PI / 2;
    lWing.position.x = -0.28;
    const rWing = new THREE.Mesh(wingGeo, birdMat);
    rWing.rotation.x = -Math.PI / 2;
    rWing.position.x = 0.28;
    bg.add(lWing, rWing);
    root.add(bg);
    soarBirds.push({
      group: bg,
      lWing,
      rWing,
      ang: (i / 7) * Math.PI * 2,
      rad: 15 + (i % 3) * 5.5,
      h: 9.5 + (i % 4) * 1.4,
      spd: 0.18 + (i % 2) * 0.05,
    });
  }

  let lastSeason: ShivaSeason | null = null;

  return {
    update: (elapsed: number, delta: number, season: ShivaSeason, nightGlow: number) => {
      // Scroll waterfall texture & rise mist droplets
      wfFoamTex.offset.y = -(elapsed * 1.15) % 1;
      const mAttr = mistGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < mistCount; i++) {
        const t = (mistSeeds[i] + elapsed * 0.42) % 1;
        mAttr.setY(i, 0.12 + t * 2.2);
        mAttr.setZ(i, 0.45 + t * 1.35);
      }
      mAttr.needsUpdate = true;
      plungeFoam.scale.setScalar(0.95 + Math.sin(elapsed * 2.6) * 0.08);

      // Gentle rowboat bob on the lake
      boatGroup.position.y = -0.06 + Math.sin(elapsed * 1.35) * 0.04;
      boatGroup.rotation.z = Math.sin(elapsed * 1.05) * 0.035;
      boatGroup.rotation.x = Math.cos(elapsed * 0.9) * 0.02;

      // Swimming fish loops
      for (const f of fishEntries) {
        const a = f.phase + elapsed * f.speed;
        const fx = 5.6 + Math.cos(a) * f.rad;
        const fz = 4.4 + Math.sin(a) * f.rad * 0.85;
        f.group.position.set(fx, -0.26, fz);
        f.group.rotation.y = -a + Math.PI;
        f.group.children[1].rotation.y = Math.sin(elapsed * 8.5 + f.phase) * 0.35;
      }

      // Ruins & pier glow at dusk/night
      runeGlowMat.emissiveIntensity = 0.35 + nightGlow * 1.9 + Math.sin(elapsed * 2.4) * 0.18;
      relicOrb.position.y = 1.12 + Math.sin(elapsed * 1.8) * 0.08;
      relicOrb.rotation.y += delta * 0.7;
      runeRing.rotation.z += delta * 0.28;
      (pierLanternGlass.material as THREE.MeshStandardMaterial).emissiveIntensity =
        0.25 + nightGlow * 2.2;

      // Scroll river whitewater foam streaks downstream
      for (const st of foamStreaks) {
        const z = ((st.offset + elapsed * 1.8 + 24) % 48) - 24;
        const x = riverXAt(z) + st.lane;
        st.mesh.position.set(x, -0.11, z);
        st.mesh.rotation.z = -Math.atan(2.5 * 0.18 * Math.cos(z * 0.18));
      }

      // Distant soaring birds
      for (const b of soarBirds) {
        const a = b.ang + elapsed * b.spd;
        b.group.position.set(
          Math.cos(a) * b.rad,
          b.h + Math.sin(elapsed * 0.8 + b.ang) * 0.65,
          Math.sin(a) * b.rad
        );
        b.group.rotation.y = -a;
        const flap = Math.sin(elapsed * 4.5 + b.ang * 3) * 0.32;
        b.lWing.rotation.y = flap;
        b.rWing.rotation.y = -flap;
      }

      // Season-reactive birch foliage, flowers & shrubs
      if (lastSeason !== season) {
        lastSeason = season;
        for (let i = 0; i < birchPlaced; i++) {
          const t = birchMeta[i].tint;
          if (season === 'spring') tmpCol.set('#4ADE80').offsetHSL(t * 0.3, 0, 0);
          else if (season === 'summer') tmpCol.set('#22C55E').offsetHSL(t * 0.3, 0, -0.05);
          else if (season === 'autumn') tmpCol.set('#F59E0B').offsetHSL(t * 0.5, 0, 0.02);
          else tmpCol.set('#E2E8F0').offsetHSL(0, 0, -t * 0.4);
          birchCrownA.setColorAt(i, tmpCol);
          birchCrownB.setColorAt(i, tmpCol.clone().offsetHSL(0.01, 0, -0.04));
        }
        if (birchCrownA.instanceColor) birchCrownA.instanceColor.needsUpdate = true;
        if (birchCrownB.instanceColor) birchCrownB.instanceColor.needsUpdate = true;
        blossomInst.visible = season !== 'winter';
      }
    },
  };
}
