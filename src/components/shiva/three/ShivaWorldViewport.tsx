import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ChevronDown, ChevronUp, Sun, CloudRain, Snowflake, Trees } from 'lucide-react';
import type {
  ShivaAgentId,
  ShivaAgentProfile,
  ShivaAnimalState,
  ShivaCameraFocus,
  ShivaEquipmentState,
  ShivaInfectionState,
  ShivaSeason,
  ShivaStructure,
  ShivaWeather,
  ShivaWorldEnvironment,
  ShivaWorldNode,
} from '../../../types/shiva.ts';
import { STUMP_POSITION, groundHeightAt } from '../../../simulation/shivaWorldData.ts';
import {
  createArmorPanelNormalMap,
  createArmorPanelTexture,
  createBarkTexture,
  createCarbonWeaveTexture,
  createGlowSpriteTexture,
  createRadialShadowTexture,
  createRoofShingleTexture,
  createShivaStudioRenderer,
  createSkyDomeMaterial,
  createStoneMasonryTexture,
  createTerrainGrainTexture,
  createWaterNormalTexture,
  createWoodRingsTexture,
  disposeObjectTree,
  scheduleNextLoopFrame,
} from './shiva3dShared.ts';
import {
  animateWildlifeModel,
  buildWildlifeModel,
  createSharedWildlifeGeometries,
  disposeSharedWildlifeGeometries,
} from './shivaWildlifeModels.ts';
import { buildWorldEnrichment } from './shivaWorldEnrichment.ts';
import { useLanguage } from '../../../i18n/LanguageContext.tsx';
import { SHIVA_WEAPON_LABELS, getLocalizedZoneName } from '../../../i18n/shivaTranslations.ts';

export { STUMP_POSITION, groundHeightAt };

function createPineTierGeometry(radius: number, height: number): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.0, height * 0.56),
    new THREE.Vector2(radius * 0.34, height * 0.2),
    new THREE.Vector2(radius * 0.68, -height * 0.08),
    new THREE.Vector2(radius, -height * 0.46),
    new THREE.Vector2(radius * 0.55, -height * 0.42),
    new THREE.Vector2(0.0, -height * 0.34),
  ];
  return new THREE.LatheGeometry(profile, 16);
}

function createGableRoofGeometry(width: number, peakH: number, depth: number): THREE.BufferGeometry {
  const halfW = width * 0.5 + 0.18;
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(0, peakH);
  shape.lineTo(halfW, 0);
  shape.lineTo(halfW - 0.11, -0.06);
  shape.lineTo(0, peakH - 0.12);
  shape.lineTo(-(halfW - 0.11), -0.06);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth: depth + 0.28,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -(depth + 0.28) * 0.5);
  return geo;
}

function createBeardedAxeBladeGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.04);
  shape.lineTo(0.09, -0.035);
  shape.quadraticCurveTo(0.16, -0.09, 0.18, -0.14);
  shape.quadraticCurveTo(0.21, 0.0, 0.17, 0.11);
  shape.lineTo(0, 0.055);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  return geo;
}

function createCrystalSwordBladeGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.028, 0);
  shape.lineTo(0.028, 0);
  shape.lineTo(0.02, 0.44);
  shape.lineTo(0, 0.54);
  shape.lineTo(-0.02, 0.44);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  return geo;
}

interface ShivaWorldViewportProps {
  agents: Record<ShivaAgentId, ShivaAgentProfile>;
  animals: ShivaAnimalState[];
  worldNodes: ShivaWorldNode[];
  structures: ShivaStructure[];
  equipment: ShivaEquipmentState;
  infection: ShivaInfectionState;
  environment: ShivaWorldEnvironment;
  onUpdateEnvironment: (partial: Partial<ShivaWorldEnvironment>) => void;
  focusAgentId: ShivaCameraFocus;
  onChangeFocus: (focus: ShivaCameraFocus) => void;
}

interface AnimatedActorRig {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  halo: THREE.Mesh;
  haloMat: THREE.MeshStandardMaterial;
  armorOverlayGroup: THREE.Group;
  armorPlateMat: THREE.MeshStandardMaterial;
  shieldMesh: THREE.Group;
  handTools: {
    axe: THREE.Group;
    pickaxe: THREE.Group;
    spear: THREE.Group;
    crystal_blade: THREE.Group;
    pistol: THREE.Group;
  };
}

export const ShivaWorldViewport: React.FC<ShivaWorldViewportProps> = ({
  agents,
  animals,
  worldNodes,
  structures,
  equipment,
  infection,
  environment,
  onUpdateEnvironment,
  focusAgentId,
  onChangeFocus,
}) => {
  const { lang, tr } = useLanguage();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webGlUnavailable, setWebGlUnavailable] = useState(false);

  const onChangeFocusRef = useRef(onChangeFocus);
  useEffect(() => {
    onChangeFocusRef.current = onChangeFocus;
  }, [onChangeFocus]);

  const liveDataRef = useRef({
    agents,
    animals,
    worldNodes,
    structures,
    equipment,
    infection,
    environment,
    focusAgentId,
  });

  useEffect(() => {
    liveDataRef.current = {
      agents,
      animals,
      worldNodes,
      structures,
      equipment,
      infection,
      environment,
      focusAgentId,
    };
  }, [agents, animals, worldNodes, structures, equipment, infection, environment, focusAgentId]);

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
    scene.background = new THREE.Color('#E0F2FE');
    scene.fog = new THREE.FogExp2('#E0F2FE', 0.013);
    if (envMap) scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(
      48,
      Math.max(container.clientWidth, 320) / Math.max(container.clientHeight, 260),
      0.15,
      160
    );
    camera.position.set(10.5, 7.8, 15.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.8;
    controls.maxDistance = 42;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.target.set(-1.5, 0.8, 1.5);
    controls.update();

    controls.addEventListener('start', () => {
      const f = liveDataRef.current.focusAgentId;
      if (f !== 'free' && f !== 'first_person') {
        onChangeFocusRef.current('free');
      }
    });

    // Procedural Atmospheric Sky Dome
    const { material: skyMat, uniforms: skyUniforms } = createSkyDomeMaterial();
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(85, 32, 20), skyMat);
    scene.add(skyDome);

    // Soft Drifting Volumetric Cloud Clusters
    const cloudsGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.85,
    });
    const cloudClusters: Array<{ group: THREE.Group; speed: number }> = [];
    for (let c = 0; c < 11; c++) {
      const cg = new THREE.Group();
      cg.position.set(-40 + c * 8.2, 14.5 + (c % 4) * 2.1, -28 + ((c * 13) % 36));
      for (let p = 0; p < 4 + (c % 2); p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(1.55 + (p % 2) * 0.65, 14, 12), cloudMat);
        puff.scale.set(1.65, 0.66, 1.18);
        puff.position.set((p - 1.5) * 1.45, (p % 2) * 0.38, ((p * 7) % 3 - 1) * 0.55);
        cg.add(puff);
      }
      cloudsGroup.add(cg);
      cloudClusters.push({ group: cg, speed: 0.28 + (c % 3) * 0.14 });
    }
    scene.add(cloudsGroup);

    const hemiLight = new THREE.HemisphereLight('#E0F2FE', '#64748B', 1.18);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFFBEB', 1.98);
    sunLight.position.set(18, 26, 12);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 75;
    sunLight.shadow.camera.left = -26;
    sunLight.shadow.camera.right = 26;
    sunLight.shadow.camera.top = 26;
    sunLight.shadow.camera.bottom = -26;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#BAE6FD', 0.72);
    rimLight.position.set(-18, 12, -20);
    scene.add(rimLight);

    // --- PROCEDURAL GRADIENT TERRAIN ---
    const terrainSize = 108;
    const segments = 136;
    const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segments, segments);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const terrainHeights = new Float32Array(pos.count);
    const terrainRiverDist = new Float32Array(pos.count);
    const terrainMeadowPatch = new Float32Array(pos.count);

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = groundHeightAt(vx, vz);
      pos.setY(i, vy);
      terrainHeights[i] = vy;
      const riverCenterX = 2.5 * Math.sin(vz * 0.18) + 4.8;
      terrainRiverDist[i] = Math.abs(vx - riverCenterX);
      terrainMeadowPatch[i] = 0.5 + 0.5 * Math.sin(vx * 0.24) * Math.cos(vz * 0.22);
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainGrain = createTerrainGrainTexture(renderer);
    const terrainMat = new THREE.MeshStandardMaterial({
      map: terrainGrain,
      bumpMap: terrainGrain,
      bumpScale: 0.08,
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.04,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    const colRiverBed = new THREE.Color('#78716C');
    const colBank = new THREE.Color('#D6CBB8');
    const colValley = new THREE.Color();
    const colMeadowAccent = new THREE.Color();
    const colMoss = new THREE.Color('#3F6212');
    const colRock = new THREE.Color('#64748B');
    const colSnow = new THREE.Color('#F8FAFC');
    const colTmp = new THREE.Color();

    const applyTerrainSeasonColors = (season: ShivaSeason) => {
      const cAttr = terrainGeo.attributes.color as THREE.BufferAttribute;
      const valleyHex =
        season === 'spring'
          ? '#4ADE80'
          : season === 'summer'
          ? '#22C55E'
          : season === 'autumn'
          ? '#C28A3F'
          : '#E2E8F0';
      const accentHex =
        season === 'spring'
          ? '#86EFAC'
          : season === 'summer'
          ? '#4D7C0F'
          : season === 'autumn'
          ? '#9A3412'
          : '#CBD5E1';
      colValley.set(valleyHex);
      colMeadowAccent.set(accentHex);

      for (let i = 0; i < pos.count; i++) {
        const vy = terrainHeights[i];
        const rDist = terrainRiverDist[i];
        const patch = terrainMeadowPatch[i];
        if (vy > 3.0) {
          const t = THREE.MathUtils.clamp((vy - 3.0) / 1.9, 0, 1);
          colTmp.copy(colRock).lerp(colSnow, t);
        } else if (vy > 1.45) {
          const t = THREE.MathUtils.clamp((vy - 1.45) / 1.55, 0, 1);
          const base = colValley.clone().lerp(season === 'winter' ? colSnow : colMoss, 0.35);
          colTmp.copy(base).lerp(colRock, t);
        } else if (vy < -0.22) {
          colTmp.copy(colRiverBed);
        } else if (rDist < 2.6 || vy < -0.02) {
          const t = THREE.MathUtils.clamp(Math.max(0, (rDist - 1.15) / 1.45), 0, 1);
          colTmp.copy(colBank).lerp(colValley, t);
        } else {
          colTmp.copy(colValley).lerp(colMeadowAccent, patch * 0.38);
        }
        cAttr.setXYZ(i, colTmp.r, colTmp.g, colTmp.b);
      }
      cAttr.needsUpdate = true;
    };

    // --- RIVER, LAKE & BRIDGE ---
    const waterNormalTex = createWaterNormalTexture(renderer);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: '#0284C7',
      emissive: new THREE.Color('#0369A1'),
      emissiveIntensity: 0.16,
      normalMap: waterNormalTex,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.08,
      metalness: 0.2,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.86,
    });
    const lakeMesh = new THREE.Mesh(new THREE.CircleGeometry(4.6, 44), waterMat);
    lakeMesh.rotation.x = -Math.PI / 2;
    lakeMesh.position.set(5.6, -0.15, 4.4);
    scene.add(lakeMesh);

    const riverPoints: THREE.Vector3[] = [];
    for (let z = -34; z <= 34; z += 3.5) {
      riverPoints.push(new THREE.Vector3(2.5 * Math.sin(z * 0.18) + 4.8, -0.17, z));
    }
    const riverRibbon = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(riverPoints), 72, 1.32, 8, false),
      waterMat
    );
    riverRibbon.scale.set(1, 0.09, 1);
    scene.add(riverRibbon);

    const bridgeZ = -1.2;
    const bridgeCenterX = 2.5 * Math.sin(bridgeZ * 0.18) + 4.8;
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(bridgeCenterX, 0.05, bridgeZ);
    const barkTex = createBarkTexture(renderer);
    const bridgeWoodMat = new THREE.MeshStandardMaterial({ map: barkTex, color: '#9C6644', roughness: 0.88 });
    const bridgePostMat = new THREE.MeshStandardMaterial({ color: '#5C3A21', roughness: 0.92 });
    for (let p = 0; p < 13; p++) {
      const t = p / 12 - 0.5;
      const px = t * 4.4;
      const archY = Math.cos(t * Math.PI) * 0.42;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 1.45), bridgeWoodMat);
      plank.position.set(px, archY, 0);
      plank.rotation.z = -Math.sin(t * Math.PI) * 0.25;
      plank.castShadow = true;
      plank.receiveShadow = true;
      bridgeGroup.add(plank);
    }
    [-0.68, 0.68].forEach((rz) => {
      const railPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6 - 0.5;
        const px = t * 4.3;
        const ay = Math.cos(t * Math.PI) * 0.42;
        railPts.push(new THREE.Vector3(px, ay + 0.58, rz));
        if (i % 2 === 0) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.72, 8), bridgePostMat);
          post.position.set(px, ay + 0.24, rz);
          post.castShadow = true;
          bridgeGroup.add(post);
        }
      }
      bridgeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 20, 0.038, 8, false), bridgePostMat));
    });
    scene.add(bridgeGroup);

    // Stepping-stone footpath connecting the study stump to the river bridge
    const dummy = new THREE.Object3D();
    const stepStoneMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.88, metalness: 0.08 });
    const stepStoneGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.06, 9);
    const stepCount = 9;
    const stepInst = new THREE.InstancedMesh(stepStoneGeo, stepStoneMat, stepCount);
    for (let s = 0; s < stepCount; s++) {
      const t = (s + 1) / (stepCount + 1);
      const sx = THREE.MathUtils.lerp(STUMP_POSITION.x + 0.6, bridgeCenterX - 2.1, t);
      const sz = THREE.MathUtils.lerp(STUMP_POSITION.z, bridgeZ, t) + Math.sin(t * Math.PI * 2) * 0.45;
      const sy = groundHeightAt(sx, sz);
      dummy.position.set(sx, sy + 0.02, sz);
      dummy.rotation.set(0, s * 0.8, 0);
      dummy.scale.set(0.85 + (s % 3) * 0.14, 1, 0.72 + ((s + 1) % 3) * 0.12);
      dummy.updateMatrix();
      stepInst.setMatrixAt(s, dummy.matrix);
    }
    stepInst.instanceMatrix.needsUpdate = true;
    stepInst.computeBoundingSphere();
    scene.add(stepInst);

    // Two rustic wooden lantern posts (stump clearing & bridge entrance) that auto-light at dusk
    const lanternGlassMat = new THREE.MeshStandardMaterial({
      color: '#FEF3C7',
      emissive: new THREE.Color('#F59E0B'),
      emissiveIntensity: 0.35,
      roughness: 0.18,
    });
    const lanternLights: THREE.PointLight[] = [];
    [
      { x: STUMP_POSITION.x + 1.45, z: STUMP_POSITION.z + 0.55 },
      { x: bridgeCenterX - 2.45, z: bridgeZ + 0.95 },
    ].forEach((lp) => {
      const lg = new THREE.Group();
      lg.position.set(lp.x, groundHeightAt(lp.x, lp.z), lp.z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 1.9, 8), bridgePostMat);
      pole.position.y = 0.95;
      pole.castShadow = true;
      lg.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.06), bridgePostMat);
      arm.position.set(0.16, 1.86, 0);
      lg.add(arm);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.1, 6), bridgePostMat);
      cap.position.set(0.32, 1.72, 0);
      lg.add(cap);
      const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), lanternGlassMat);
      bulb.position.set(0.32, 1.58, 0);
      lg.add(bulb);
      const pLight = new THREE.PointLight('#FBBF24', 0.2, 8.5, 1.5);
      pLight.position.set(0.32, 1.52, 0);
      lg.add(pLight);
      lanternLights.push(pLight);
      scene.add(lg);
    });

    // Water lily pads & pink lotus blossoms on the lake
    const lilyMat = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.65 });
    const lotusMat = new THREE.MeshStandardMaterial({ color: '#F472B6', emissive: '#BE185D', emissiveIntensity: 0.15, roughness: 0.4 });
    [
      [4.2, 3.6, 0.34, true],
      [6.4, 3.2, 0.28, false],
      [5.1, 5.4, 0.38, true],
      [6.9, 5.1, 0.25, false],
      [4.4, 5.8, 0.31, false],
      [7.1, 4.1, 0.32, true],
    ].forEach(([lx, lz, lr, hasFlower]) => {
      const pad = new THREE.Mesh(new THREE.CircleGeometry(lr as number, 16, 0.25, Math.PI * 1.85), lilyMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(lx as number, -0.125, lz as number);
      scene.add(pad);
      if (hasFlower) {
        const flower = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.1, 6), lotusMat);
        flower.rotation.x = Math.PI;
        flower.position.set(lx as number, -0.07, lz as number);
        scene.add(flower);
      }
    });

    // Riverbank Reeds (InstancedMesh)
    const reedCount = 60;
    const reedInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.012, 0.022, 0.85, 6),
      new THREE.MeshStandardMaterial({ color: '#3F6212', roughness: 0.82 }),
      reedCount
    );
    for (let i = 0; i < reedCount; i++) {
      const rz = -16 + i * 0.55;
      const riverX = 2.5 * Math.sin(rz * 0.18) + 4.8;
      const rx = riverX + (i % 2 === 0 ? 1 : -1) * (1.28 + (i % 3) * 0.22);
      const ry = groundHeightAt(rx, rz);
      dummy.position.set(rx, ry + 0.36, rz);
      dummy.rotation.set(Math.sin(i) * 0.12, i * 0.7, Math.cos(i) * 0.12);
      dummy.scale.set(1, 0.75 + (i % 4) * 0.18, 1);
      dummy.updateMatrix();
      reedInst.setMatrixAt(i, dummy.matrix);
    }
    reedInst.instanceMatrix.needsUpdate = true;
    reedInst.computeBoundingSphere();
    scene.add(reedInst);

    // --- BACKGROUND FOREST ---
    const treeCount = 66;
    const trunkGeo = new THREE.CylinderGeometry(0.1, 0.25, 1.7, 12);
    const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, color: '#FFFFFF', roughness: 0.92 });
    const canopyLowerGeo = createPineTierGeometry(1.24, 1.38);
    const canopyMid1Geo = createPineTierGeometry(1.0, 1.22);
    const canopyMid2Geo = createPineTierGeometry(0.75, 1.05);
    const canopyTopGeo = createPineTierGeometry(0.48, 0.88);
    const canopyMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.76 });

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const canopyLowerInst = new THREE.InstancedMesh(canopyLowerGeo, canopyMat, treeCount);
    const canopyMid1Inst = new THREE.InstancedMesh(canopyMid1Geo, canopyMat, treeCount);
    const canopyMid2Inst = new THREE.InstancedMesh(canopyMid2Geo, canopyMat, treeCount);
    const canopyTopInst = new THREE.InstancedMesh(canopyTopGeo, canopyMat, treeCount);

    const treePositions: Array<{ x: number; z: number; scale: number; tint: number }> = [];
    const tintColor = new THREE.Color();

    let placed = 0;
    for (let i = 0; placed < treeCount && i < 340; i++) {
      const ang = i * 2.39996;
      const rad = 8.4 + ((i * 19) % 28);
      const tx = Math.cos(ang) * rad;
      const tz = Math.sin(ang) * rad;
      const ty = groundHeightAt(tx, tz);
      if (ty < -0.02 || ty > 2.35) continue;
      if (Math.hypot(tx - STUMP_POSITION.x, tz - STUMP_POSITION.z) < 4.5) continue;
      if (Math.hypot(tx - bridgeCenterX, tz - bridgeZ) < 3.8) continue;

      const sc = 0.85 + ((i * 13) % 34) / 100;
      dummy.position.set(tx, ty + 0.8 * sc, tz);
      dummy.scale.set(sc, sc, sc);
      dummy.rotation.y = i * 0.7;
      dummy.updateMatrix();
      trunkInst.setMatrixAt(placed, dummy.matrix);

      dummy.position.set(tx, ty + 1.55 * sc, tz);
      dummy.updateMatrix();
      canopyLowerInst.setMatrixAt(placed, dummy.matrix);

      dummy.position.set(tx, ty + 2.22 * sc, tz);
      dummy.rotation.y = i * 0.7 + 0.45;
      dummy.updateMatrix();
      canopyMid1Inst.setMatrixAt(placed, dummy.matrix);

      dummy.position.set(tx, ty + 2.82 * sc, tz);
      dummy.rotation.y = i * 0.7 + 0.9;
      dummy.updateMatrix();
      canopyMid2Inst.setMatrixAt(placed, dummy.matrix);

      dummy.position.set(tx, ty + 3.35 * sc, tz);
      dummy.rotation.y = i * 0.7 + 1.35;
      dummy.updateMatrix();
      canopyTopInst.setMatrixAt(placed, dummy.matrix);

      treePositions.push({ x: tx, z: tz, scale: sc, tint: (i % 5) * 0.04 });
      placed++;
    }
    [trunkInst, canopyLowerInst, canopyMid1Inst, canopyMid2Inst, canopyTopInst].forEach((inst) => {
      inst.count = placed;
      inst.castShadow = true;
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      scene.add(inst);
    });

    // --- BOULDERS, REEDS & CRYSTAL CAVERN ---
    const rockCount = 46;
    const boulderInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.42, 1),
      new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.88, metalness: 0.08 }),
      rockCount
    );
    for (let r = 0; r < rockCount; r++) {
      const rz = -22 + r * 0.95;
      const riverX = 2.5 * Math.sin(rz * 0.18) + 4.8;
      const rx = riverX + (r % 2 === 0 ? 1 : -1) * (1.6 + (r % 4) * 0.36);
      const ry = groundHeightAt(rx, rz);
      dummy.position.set(rx, ry + 0.2, rz);
      dummy.scale.set(0.55 + (r % 4) * 0.2, 0.4 + (r % 3) * 0.14, 0.55 + (r % 3) * 0.2);
      dummy.rotation.set(r * 0.4, r * 0.9, r * 0.2);
      dummy.updateMatrix();
      boulderInst.setMatrixAt(r, dummy.matrix);
      tintColor.set(r % 2 === 0 ? '#64748B' : '#94A3B8');
      boulderInst.setColorAt(r, tintColor);
    }
    boulderInst.instanceMatrix.needsUpdate = true;
    if (boulderInst.instanceColor) boulderInst.instanceColor.needsUpdate = true;
    scene.add(boulderInst);

    // Meadow Grass & Wildflower Tufts (InstancedMesh)
    const floraCount = 120;
    const floraGeo = new THREE.ConeGeometry(0.11, 0.24, 5);
    const floraMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.78 });
    const floraInst = new THREE.InstancedMesh(floraGeo, floraMat, floraCount);
    const floraSeeds: Array<{ tint: number; isBlossom: boolean }> = [];
    let floraPlaced = 0;
    for (let f = 0; f < 260 && floraPlaced < floraCount; f++) {
      const ang = f * 2.39996 + 0.5;
      const rad = 2.1 + ((f * 17) % 160) / 10;
      const fx = Math.cos(ang) * rad;
      const fz = Math.sin(ang) * rad;
      const fy = groundHeightAt(fx, fz);
      const riverCx = 2.5 * Math.sin(fz * 0.18) + 4.8;
      if (fy < 0.06 || fy > 1.75 || Math.abs(fx - riverCx) < 1.9) continue;
      const sc = 0.75 + ((f * 11) % 45) / 100;
      dummy.position.set(fx, fy + 0.08 * sc, fz);
      dummy.rotation.set(((f % 5) - 2) * 0.08, f * 1.1, ((f % 3) - 1) * 0.08);
      dummy.scale.set(sc, sc * (0.85 + (f % 3) * 0.2), sc);
      dummy.updateMatrix();
      floraInst.setMatrixAt(floraPlaced, dummy.matrix);
      floraSeeds.push({ tint: (f % 7) * 0.03, isBlossom: f % 4 === 0 });
      floraPlaced++;
    }
    floraInst.count = floraPlaced;
    floraInst.instanceMatrix.needsUpdate = true;
    floraInst.computeBoundingSphere();
    scene.add(floraInst);

    // Crystal Cavern (x: 7.5, z: -8.5)
    const caveGroup = new THREE.Group();
    caveGroup.position.set(7.5, groundHeightAt(7.5, -8.5), -8.5);
    const rockMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9, metalness: 0.12 });
    [
      { p: [-1.15, 0.95, 0], s: [0.95, 1.25, 1.1] },
      { p: [1.15, 0.9, 0], s: [0.95, 1.2, 1.1] },
      { p: [0, 2.05, -0.25], s: [1.4, 0.75, 1.15] },
      { p: [0, 1.1, -1.0], s: [1.35, 1.25, 0.8] },
    ].forEach((rk) => {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 1), rockMat);
      m.position.set(rk.p[0], rk.p[1], rk.p[2]);
      m.scale.set(rk.s[0], rk.s[1], rk.s[2]);
      m.castShadow = true;
      caveGroup.add(m);
    });
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: '#38BDF8',
      emissive: new THREE.Color('#0284C7'),
      emissiveIntensity: 0.95,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.9,
    });
    const buildCrystalSpire = (rad: number, height: number, mat: THREE.Material): THREE.Group => {
      const spire = new THREE.Group();
      const shaftH = height * 0.68;
      const tipH = height * 0.32;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.78, rad, shaftH, 6), mat);
      shaft.position.y = shaftH * 0.5;
      shaft.castShadow = true;
      spire.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.78, tipH, 6), mat);
      tip.position.y = shaftH + tipH * 0.5;
      tip.castShadow = true;
      spire.add(tip);
      return spire;
    };

    [
      { pos: [0, 0.15, 0.32], rot: [0.05, 0.1, 0], rad: 0.24, h: 1.38 },
      { pos: [-0.38, 0.12, 0.44], rot: [0.22, 0.3, 0.36], rad: 0.16, h: 0.96 },
      { pos: [0.36, 0.14, 0.4], rot: [-0.16, -0.2, -0.34], rad: 0.18, h: 1.06 },
    ].forEach((cs) => {
      const spire = buildCrystalSpire(cs.rad, cs.h, crystalMat);
      spire.position.set(cs.pos[0], cs.pos[1], cs.pos[2]);
      spire.rotation.set(cs.rot[0], cs.rot[1], cs.rot[2]);
      caveGroup.add(spire);
    });
    scene.add(caveGroup);

    // --- SAFE STUDY STUMP ---
    const stumpGroup = new THREE.Group();
    const stumpY = groundHeightAt(STUMP_POSITION.x, STUMP_POSITION.z);
    stumpGroup.position.set(STUMP_POSITION.x, stumpY, STUMP_POSITION.z);
    const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, color: '#FFFFFF', roughness: 0.92 });
    const stumpCore = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.88, 0),
          new THREE.Vector2(0.68, 0.16),
          new THREE.Vector2(0.56, 0.38),
          new THREE.Vector2(0.55, 0.56),
          new THREE.Vector2(0.0, 0.56),
        ],
        26
      ),
      barkMat
    );
    stumpCore.castShadow = true;
    stumpCore.receiveShadow = true;
    stumpGroup.add(stumpCore);
    const woodRingsTex = createWoodRingsTexture(renderer);
    const stumpSeat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.54, 0.032, 26),
      new THREE.MeshStandardMaterial({ map: woodRingsTex, roughness: 0.72 })
    );
    stumpSeat.position.y = 0.57;
    stumpGroup.add(stumpSeat);
    const clearingRing = new THREE.Mesh(
      new THREE.RingGeometry(1.18, 1.24, 44),
      new THREE.MeshBasicMaterial({ color: '#2563EB', transparent: true, opacity: 0.3, side: THREE.DoubleSide })
    );
    clearingRing.rotation.x = -Math.PI / 2;
    clearingRing.position.y = 0.03;
    stumpGroup.add(clearingRing);
    scene.add(stumpGroup);

    const stoneTex = createStoneMasonryTexture(renderer);
    const shingleRedTex = createRoofShingleTexture(renderer, '#991B1B', '#B91C1C');
    const shingleSlateTex = createRoofShingleTexture(renderer, '#1E293B', '#334155');
    const stoneMasonryMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9, metalness: 0.08 });
    const glowSpriteTex = createGlowSpriteTexture();

    // --- ENRICHED WORLD BIOMES, WATERFALL, RUINS, PIER, BIRCH GROVES & WILDFLOWERS ---
    const worldEnrichment = buildWorldEnrichment({
      scene,
      renderer,
      barkTex,
      stoneTex,
      glowSpriteTex,
      bridgeCenterX,
      bridgeZ,
    });

    // --- DYNAMIC HARVESTABLE RESOURCE NODES ---
    const worldNodeMeshes = new Map<string, { full: THREE.Group; stump: THREE.Group }>();
    const buildResourceNodeGroup = (node: ShivaWorldNode): { full: THREE.Group; stump: THREE.Group } => {
      const full = new THREE.Group();
      const stump = new THREE.Group();
      const gy = groundHeightAt(node.x, node.z);
      full.position.set(node.x, gy, node.z);
      stump.position.set(node.x, gy, node.z);

      if (node.kind === 'tree') {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 1.65, 12), barkMat);
        trunk.position.y = 0.82;
        trunk.castShadow = true;
        full.add(trunk);
        // Exposed root buttresses
        for (let r = 0; r < 4; r++) {
          const ang = (r / 4) * Math.PI * 2 + 0.3;
          const root = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.36, 7), barkMat);
          root.position.set(Math.cos(ang) * 0.18, 0.12, Math.sin(ang) * 0.18);
          root.rotation.set(Math.sin(ang) * 0.55, 0, -Math.cos(ang) * 0.55);
          full.add(root);
        }
        const foliageMat = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.75 });
        [1.55, 2.2, 2.75].forEach((yOff, idx) => {
          const cone = new THREE.Mesh(createPineTierGeometry(1.1 - idx * 0.24, 1.2 - idx * 0.16), foliageMat);
          cone.position.y = yOff;
          cone.castShadow = true;
          full.add(cone);
        });
        const felled = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.25, 0.28, 12), barkMat);
        felled.position.y = 0.14;
        stump.add(felled);
        const felledTop = new THREE.Mesh(
          new THREE.CylinderGeometry(0.185, 0.185, 0.02, 12),
          new THREE.MeshStandardMaterial({ map: woodRingsTex, roughness: 0.72 })
        );
        felledTop.position.y = 0.285;
        stump.add(felledTop);
      } else if (node.kind === 'stone_ore' || node.kind === 'iron_ore') {
        const isIron = node.kind === 'iron_ore';
        const mat = new THREE.MeshStandardMaterial({
          color: isIron ? '#475569' : '#94A3B8',
          roughness: isIron ? 0.45 : 0.85,
          metalness: isIron ? 0.68 : 0.1,
        });
        [
          { p: [0, 0.34, 0], s: [1.0, 0.85, 0.95], r: 0.52 },
          { p: [-0.32, 0.22, 0.18], s: [0.85, 0.75, 0.8], r: 0.36 },
          { p: [0.28, 0.2, -0.2], s: [0.8, 0.7, 0.85], r: 0.34 },
        ].forEach((cl, idx) => {
          const b = new THREE.Mesh(new THREE.DodecahedronGeometry(cl.r, 0), mat);
          b.position.set(cl.p[0], cl.p[1], cl.p[2]);
          b.scale.set(cl.s[0], cl.s[1], cl.s[2]);
          b.rotation.set(idx * 0.6, idx * 1.1, 0);
          b.castShadow = true;
          full.add(b);
        });
        if (isIron) {
          const veinMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.85, roughness: 0.22 });
          [
            [0.24, 0.44, 0.22],
            [-0.18, 0.38, -0.16],
          ].forEach(([vx, vy, vz]) => {
            const vein = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), veinMat);
            vein.position.set(vx, vy, vz);
            full.add(vein);
          });
        }
        const rubble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), mat);
        rubble.position.y = 0.08;
        stump.add(rubble);
      } else if (node.kind === 'berry_bush' || node.kind === 'herb_patch') {
        const isBerry = node.kind === 'berry_bush';
        const leafMat = new THREE.MeshStandardMaterial({ color: isBerry ? '#16A34A' : '#10B981', roughness: 0.78 });
        [
          [0, 0.25, 0, 0.34],
          [-0.22, 0.2, 0.14, 0.24],
          [0.24, 0.2, -0.12, 0.25],
          [0.05, 0.22, 0.22, 0.22],
        ].forEach(([bx, by, bz, br]) => {
          const clump = new THREE.Mesh(new THREE.IcosahedronGeometry(br, 1), leafMat);
          clump.scale.set(1.15, 0.82, 1.15);
          clump.position.set(bx, by, bz);
          clump.castShadow = true;
          full.add(clump);
        });
        const dotMat = new THREE.MeshPhysicalMaterial({
          color: isBerry ? '#EF4444' : '#A855F7',
          roughness: 0.25,
          clearcoat: 0.8,
        });
        [
          [0.18, 0.38, 0.22],
          [-0.22, 0.34, 0.16],
          [0.04, 0.44, -0.18],
          [-0.08, 0.38, 0.28],
          [0.26, 0.32, -0.12],
        ].forEach(([dx, dy, dz]) => {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), dotMat);
          dot.position.set(dx, dy, dz);
          full.add(dot);
        });
      } else if (node.kind === 'crystal_vein') {
        const cradle = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), rockMat);
        cradle.scale.set(1.25, 0.52, 1.15);
        cradle.position.y = 0.14;
        full.add(cradle);
        [
          { p: [0, 0.12, 0], rot: [0.05, 0, -0.05], rad: 0.15, h: 0.95 },
          { p: [0.2, 0.1, 0.12], rot: [0.25, 0.3, -0.35], rad: 0.11, h: 0.68 },
          { p: [-0.18, 0.1, -0.1], rot: [-0.2, -0.2, 0.34], rad: 0.1, h: 0.6 },
        ].forEach((c) => {
          const sp = buildCrystalSpire(c.rad, c.h, crystalMat);
          sp.position.set(c.p[0], c.p[1], c.p[2]);
          sp.rotation.set(c.rot[0], c.rot[1], c.rot[2]);
          full.add(sp);
        });
      }

      scene.add(full);
      scene.add(stump);
      return { full, stump };
    };

    // --- DYNAMIC BUILT STRUCTURES ---
    const structureMeshes = new Map<string, THREE.Group>();
    const buildStructureGroup = (st: ShivaStructure): THREE.Group => {
      const g = new THREE.Group();
      const gy = groundHeightAt(st.x, st.z);
      g.position.set(st.x, gy, st.z);
      const timberMat = new THREE.MeshStandardMaterial({ map: barkTex, color: '#B45309', roughness: 0.85 });
      const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.9 });
      const steelMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.82, roughness: 0.28 });
      const brassMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.88, roughness: 0.22 });
      const windowGlowMat = new THREE.MeshStandardMaterial({
        color: '#FEF08A',
        emissive: new THREE.Color('#F59E0B'),
        emissiveIntensity: 0.85,
        roughness: 0.2,
      });

      if (st.kind === 'campfire') {
        const ashBed = new THREE.Mesh(
          new THREE.CylinderGeometry(0.4, 0.44, 0.05, 16),
          new THREE.MeshStandardMaterial({ color: '#1E293B', emissive: '#EA580C', emissiveIntensity: 0.45, roughness: 0.95 })
        );
        ashBed.position.y = 0.025;
        g.add(ashBed);
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2;
          const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11 + (i % 3) * 0.02, 0), stoneMasonryMat);
          stone.scale.set(1.1, 0.72, 1.0);
          stone.position.set(Math.cos(ang) * 0.44, 0.07, Math.sin(ang) * 0.44);
          stone.rotation.set(i * 0.4, ang, 0);
          g.add(stone);
        }
        [0, 0.78, 1.57, 2.35].forEach((r, lIdx) => {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.74, 8), darkWoodMat);
          log.rotation.z = Math.PI / 2 - 0.14;
          log.rotation.y = r;
          log.position.y = 0.09 + (lIdx % 2) * 0.04;
          g.add(log);
        });
        const flameGroup = new THREE.Group();
        flameGroup.position.y = 0.16;
        flameGroup.name = 'campfire_flame';
        const outerFlame = new THREE.Mesh(
          new THREE.ConeGeometry(0.22, 0.56, 8),
          new THREE.MeshBasicMaterial({ color: '#F97316', transparent: true, opacity: 0.88 })
        );
        outerFlame.position.y = 0.24;
        flameGroup.add(outerFlame);
        const innerFlame = new THREE.Mesh(
          new THREE.ConeGeometry(0.12, 0.36, 7),
          new THREE.MeshBasicMaterial({ color: '#FEF08A' })
        );
        innerFlame.position.y = 0.18;
        flameGroup.add(innerFlame);
        g.add(flameGroup);

        const emberLight = new THREE.PointLight('#FB923C', 1.6, 8);
        emberLight.position.y = 0.62;
        g.add(emberLight);

        // Rising campfire ember sparks
        const emberCount = 16;
        const emberPos = new Float32Array(emberCount * 3);
        const emberSeeds = new Float32Array(emberCount);
        for (let ei = 0; ei < emberCount; ei++) {
          emberSeeds[ei] = ei / emberCount;
          emberPos[ei * 3] = (Math.sin(ei * 3.1) * 0.18);
          emberPos[ei * 3 + 1] = 0.3 + (ei / emberCount) * 1.4;
          emberPos[ei * 3 + 2] = (Math.cos(ei * 2.7) * 0.18);
        }
        const emberGeo = new THREE.BufferGeometry();
        emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
        const emberPoints = new THREE.Points(
          emberGeo,
          new THREE.PointsMaterial({
            color: '#FDE047',
            size: 0.11,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        emberPoints.name = 'campfire_embers';
        emberPoints.userData.seeds = emberSeeds;
        g.add(emberPoints);
      } else if (st.kind === 'workbench') {
        const top = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.11, 0.78), timberMat);
        top.position.y = 0.74;
        top.castShadow = true;
        g.add(top);
        const lowerShelf = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.05, 0.58), darkWoodMat);
        lowerShelf.position.y = 0.22;
        g.add(lowerShelf);
        [
          [-0.54, -0.29],
          [0.54, -0.29],
          [-0.54, 0.29],
          [0.54, 0.29],
        ].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.72, 0.11), darkWoodMat);
          leg.position.set(lx, 0.36, lz);
          leg.castShadow = true;
          g.add(leg);
        });
        // Horned Blacksmith Anvil
        const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.18), steelMat);
        anvilBase.position.set(-0.32, 0.86, 0);
        g.add(anvilBase);
        const anvilHorn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.2, 8), steelMat);
        anvilHorn.rotation.z = -Math.PI / 2;
        anvilHorn.position.set(-0.12, 0.89, 0);
        g.add(anvilHorn);
        // Bench Vise + Hammer Prop
        const vise = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.12), brassMat);
        vise.position.set(0.54, 0.78, 0.36);
        g.add(vise);
        const hammerHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.36, 8), darkWoodMat);
        hammerHandle.rotation.z = Math.PI / 2;
        hammerHandle.rotation.y = 0.45;
        hammerHandle.position.set(0.22, 0.82, -0.08);
        g.add(hammerHandle);
        const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.065, 0.12), steelMat);
        hammerHead.rotation.y = 0.45;
        hammerHead.position.set(0.35, 0.83, -0.15);
        g.add(hammerHead);
      } else if (st.kind === 'shelter' || st.kind === 'workshop') {
        const isWork = st.kind === 'workshop';
        const w = isWork ? 2.6 : 2.15;
        const h = isWork ? 1.7 : 1.42;
        const d = isWork ? 2.3 : 1.95;
        const plinthH = 0.24;

        // Stone Masonry Foundation Plinth
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, plinthH, d + 0.22), stoneMasonryMat);
        plinth.position.y = plinthH * 0.5;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        g.add(plinth);

        // Main Structure Walls
        const walls = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          isWork ? steelMat : timberMat
        );
        walls.position.y = plinthH + h * 0.5;
        walls.castShadow = true;
        walls.receiveShadow = true;
        g.add(walls);

        // Corner Structural Posts / Columns
        [-w * 0.5, w * 0.5].forEach((cx) => {
          [-d * 0.5, d * 0.5].forEach((cz) => {
            const post = new THREE.Mesh(
              new THREE.BoxGeometry(0.14, h + 0.04, 0.14),
              isWork ? brassMat : darkWoodMat
            );
            post.position.set(cx, plinthH + h * 0.5, cz);
            g.add(post);
          });
        });

        // Overhanging Pitched Gable Roof + Ridge Beam + Chimney
        const roofMat = new THREE.MeshStandardMaterial({
          map: isWork ? shingleSlateTex : shingleRedTex,
          roughness: 0.72,
          metalness: isWork ? 0.35 : 0.05,
        });
        const roofPeak = isWork ? 0.96 : 0.88;
        const roof = new THREE.Mesh(createGableRoofGeometry(w, roofPeak, d), roofMat);
        roof.position.y = plinthH + h - 0.02;
        roof.castShadow = true;
        g.add(roof);

        const ridgeBeam = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.12, d + 0.36),
          isWork ? steelMat : darkWoodMat
        );
        ridgeBeam.position.y = plinthH + h + roofPeak - 0.02;
        g.add(ridgeBeam);

        const chimney = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.16, 0.75, 8),
          isWork ? steelMat : stoneMasonryMat
        );
        chimney.position.set(-w * 0.28, plinthH + h + roofPeak * 0.75, -d * 0.2);
        chimney.castShadow = true;
        g.add(chimney);

        // Recessed Framed Door + Porch Step + Handle
        const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.06, 0.1), darkWoodMat);
        doorFrame.position.set(0, plinthH + 0.53, d * 0.5 + 0.01);
        g.add(doorFrame);
        const doorLeaf = new THREE.Mesh(
          new THREE.BoxGeometry(0.56, 0.96, 0.08),
          isWork ? steelMat : timberMat
        );
        doorLeaf.position.set(0, plinthH + 0.5, d * 0.5 + 0.03);
        g.add(doorLeaf);
        const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), brassMat);
        doorKnob.position.set(0.19, plinthH + 0.52, d * 0.5 + 0.08);
        g.add(doorKnob);
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.34), stoneMasonryMat);
        step.position.set(0, 0.06, d * 0.5 + 0.22);
        g.add(step);

        // Framed Glowing Side Windows
        [-w * 0.5 - 0.02, w * 0.5 + 0.02].forEach((wx) => {
          const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.58), darkWoodMat);
          winFrame.position.set(wx, plinthH + h * 0.55, 0);
          g.add(winFrame);
          const pane = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.4, 0.46), windowGlowMat);
          pane.position.set(wx, plinthH + h * 0.55, 0);
          g.add(pane);
        });

        // Hanging Porch Brass Lantern on Wall Bracket
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.24), steelMat);
        bracket.position.set(0.62, plinthH + 1.08, d * 0.5 + 0.12);
        g.add(bracket);
        const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), windowGlowMat);
        lantern.position.set(0.62, plinthH + 0.96, d * 0.5 + 0.22);
        g.add(lantern);
      } else if (st.kind === 'auto_turret') {
        const pedestalCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.16, 12), steelMat);
        pedestalCollar.position.y = 0.72;
        g.add(pedestalCollar);
        for (let t = 0; t < 3; t++) {
          const ang = (t / 3) * Math.PI * 2;
          const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.85, 8), steelMat);
          strut.position.set(Math.cos(ang) * 0.24, 0.38, Math.sin(ang) * 0.24);
          strut.rotation.set(-Math.sin(ang) * 0.42, 0, Math.cos(ang) * 0.42);
          g.add(strut);
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.06, 8), brassMat);
          pad.position.set(Math.cos(ang) * 0.42, 0.03, Math.sin(ang) * 0.42);
          g.add(pad);
        }

        const turretHeadGroup = new THREE.Group();
        turretHeadGroup.position.y = 1.02;
        turretHeadGroup.name = 'turret_head';
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.56), steelMat);
        housing.castShadow = true;
        turretHeadGroup.add(housing);
        const sensorOptic = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 12, 10),
          new THREE.MeshBasicMaterial({ color: '#38BDF8' })
        );
        sensorOptic.position.set(0, 0.14, 0.18);
        turretHeadGroup.add(sensorOptic);

        const barrelMat = new THREE.MeshStandardMaterial({ color: '#0EA5E9', emissive: '#0284C7', emissiveIntensity: 0.78 });
        [-0.12, 0.12].forEach((bx) => {
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.046, 0.58, 10), barrelMat);
          barrel.rotation.x = Math.PI / 2;
          barrel.position.set(bx, 0, 0.42);
          turretHeadGroup.add(barrel);
          const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.012, 8, 16), brassMat);
          muzzle.position.set(bx, 0, 0.7);
          turretHeadGroup.add(muzzle);
        });
        g.add(turretHeadGroup);
      } else {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.64, 0.66), timberMat);
        crate.position.y = 0.32;
        crate.castShadow = true;
        g.add(crate);
        [-0.36, 0.36].forEach((sx) => {
          const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.66, 0.68), steelMat);
          strap.position.set(sx, 0.32, 0);
          g.add(strap);
        });
      }

      scene.add(g);
      return g;
    };

    const shadowTex = createRadialShadowTexture();
    const armorPanelTex = createArmorPanelTexture(renderer);
    const armorNormalTex = createArmorPanelNormalMap(renderer);
    const carbonWeaveTex = createCarbonWeaveTexture(renderer);
    const axeBladeGeo = createBeardedAxeBladeGeometry();
    const crystalBladeGeo = createCrystalSwordBladeGeometry();

    // --- ARCHI ACTOR WITH DYNAMIC ARMOR, SHIELD, TOOLS & PISTOL ---
    const buildAgentRig = (): AnimatedActorRig => {
      const group = new THREE.Group();
      const shellMat = new THREE.MeshPhysicalMaterial({
        color: '#F8FAFC',
        map: armorPanelTex,
        normalMap: armorNormalTex,
        normalScale: new THREE.Vector2(0.42, 0.42),
        roughness: 0.16,
        metalness: 0.24,
        clearcoat: 1.0,
        iridescence: 0.25,
      });
      const jointMat = new THREE.MeshPhysicalMaterial({
        color: '#1E293B',
        map: carbonWeaveTex,
        roughness: 0.28,
        metalness: 0.72,
        clearcoat: 0.45,
      });
      const chromeMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.1, metalness: 0.96 });
      const glowMat = new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: new THREE.Color('#0EA5E9'),
        emissiveIntensity: 1.4,
        roughness: 0.14,
      });
      const haloMat = glowMat.clone();
      const armorPlateMat = new THREE.MeshPhysicalMaterial({
        color: '#92400E',
        roughness: 0.28,
        metalness: 0.65,
        clearcoat: 0.78,
      });

      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.35, 1.35),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.56 })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.025;
      group.add(shadow);

      const makeLeg = (sideX: number) => {
        const legPivot = new THREE.Group();
        legPivot.position.set(sideX, 0.68, 0);
        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.22, 6, 14), shellMat);
        thigh.position.y = -0.17;
        thigh.castShadow = true;
        legPivot.add(thigh);
        const knee = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.11, 14), jointMat);
        knee.rotation.z = Math.PI / 2;
        knee.position.set(0, -0.34, 0.015);
        legPivot.add(knee);
        const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.22, 6, 14), shellMat);
        shin.position.y = -0.5;
        shin.castShadow = true;
        legPivot.add(shin);
        const ankleRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.01, 6, 16), chromeMat);
        ankleRing.rotation.x = Math.PI / 2;
        ankleRing.position.set(0, -0.6, 0.01);
        legPivot.add(ankleRing);
        const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.1, 4, 12), jointMat);
        boot.rotation.x = Math.PI / 2;
        boot.position.set(0, -0.65, 0.035);
        legPivot.add(boot);
        group.add(legPivot);
        return legPivot;
      };

      const leftLeg = makeLeg(-0.14);
      const rightLeg = makeLeg(0.14);

      const torso = new THREE.Group();
      torso.position.set(0, 1.0, 0);
      const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.28, 18), jointMat);
      waist.position.y = -0.14;
      torso.add(waist);
      const chestShell = new THREE.Mesh(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.16, -0.16),
            new THREE.Vector2(0.245, 0.06),
            new THREE.Vector2(0.225, 0.26),
            new THREE.Vector2(0.0, 0.28),
          ],
          22
        ),
        shellMat
      );
      chestShell.scale.set(1.12, 1.0, 0.8);
      chestShell.position.y = 0.1;
      chestShell.castShadow = true;
      torso.add(chestShell);

      // Sculpted Beveled Armor Vest & Pauldron Caps (toggled by equipment.armorTier)
      const armorOverlayGroup = new THREE.Group();
      const chestPlateL = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.18, 6, 12), armorPlateMat);
      chestPlateL.scale.set(1.05, 1.0, 0.65);
      chestPlateL.position.set(-0.11, 0.14, 0.12);
      chestPlateL.rotation.z = 0.12;
      armorOverlayGroup.add(chestPlateL);
      const chestPlateR = chestPlateL.clone();
      chestPlateR.position.x = 0.11;
      chestPlateR.rotation.z = -0.12;
      armorOverlayGroup.add(chestPlateR);

      const backPackPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.34, 6), armorPlateMat);
      backPackPlate.scale.set(1.1, 1.0, 0.62);
      backPackPlate.position.set(0, 0.12, -0.12);
      armorOverlayGroup.add(backPackPlate);

      const utilityBelt = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.028, 8, 22), armorPlateMat);
      utilityBelt.rotation.x = Math.PI / 2;
      utilityBelt.scale.set(1.08, 0.84, 1);
      utilityBelt.position.set(0, -0.06, 0);
      armorOverlayGroup.add(utilityBelt);

      [-0.29, 0.29].forEach((sx) => {
        const shoulderArmor = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
          armorPlateMat
        );
        shoulderArmor.position.set(sx, 0.25, 0);
        shoulderArmor.rotation.z = sx < 0 ? 0.35 : -0.35;
        armorOverlayGroup.add(shoulderArmor);
      });
      armorOverlayGroup.visible = false;
      torso.add(armorOverlayGroup);

      const chestCoreRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.016, 10, 26), chromeMat);
      chestCoreRing.position.set(0, 0.14, 0.195);
      torso.add(chestCoreRing);
      const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 1), glowMat);
      chestCore.position.set(0, 0.14, 0.195);
      torso.add(chestCore);

      // Sculpted dorsal backpack power core & twin shoulder telemetry fins
      const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.14), jointMat);
      backpack.position.set(0, 0.14, -0.19);
      backpack.castShadow = true;
      torso.add(backpack);
      const backCore = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), glowMat);
      backCore.rotation.x = Math.PI / 2;
      backCore.position.set(0, 0.16, -0.265);
      torso.add(backCore);
      [-0.17, 0.17].forEach((fx) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.22, 0.1), chromeMat);
        fin.position.set(fx, 0.34, -0.14);
        fin.rotation.x = -0.35;
        fin.rotation.z = fx < 0 ? 0.18 : -0.18;
        torso.add(fin);
      });
      group.add(torso);

      const makeArm = (dir: -1 | 1) => {
        const armPivot = new THREE.Group();
        armPivot.position.set(dir * 0.31, 1.24, 0);
        const pauldron = new THREE.Mesh(
          new THREE.SphereGeometry(0.105, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.65),
          shellMat
        );
        pauldron.rotation.z = dir * -0.3;
        armPivot.add(pauldron);
        const upperShaft = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.18, 6, 10), shellMat);
        upperShaft.position.y = -0.15;
        upperShaft.castShadow = true;
        armPivot.add(upperShaft);
        const elbowJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.08, 12), jointMat);
        elbowJoint.rotation.z = Math.PI / 2;
        elbowJoint.position.set(0, -0.29, 0.01);
        armPivot.add(elbowJoint);
        const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.18, 6, 10), shellMat);
        forearm.position.set(0, -0.42, 0.02);
        forearm.rotation.x = -0.12;
        armPivot.add(forearm);
        const wristRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.009, 6, 14), chromeMat);
        wristRing.rotation.x = Math.PI / 2;
        wristRing.position.set(0, -0.51, 0.03);
        armPivot.add(wristRing);
        const gauntlet = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), jointMat);
        gauntlet.scale.set(0.88, 1.25, 0.95);
        gauntlet.position.set(0, -0.56, 0.04);
        armPivot.add(gauntlet);
        group.add(armPivot);
        return armPivot;
      };

      const leftArm = makeArm(-1);
      const rightArm = makeArm(1);

      // Left-hand Riveted Bossed Shield
      const shieldMesh = new THREE.Group();
      const shieldDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.25, 0.036, 18),
        new THREE.MeshStandardMaterial({ map: barkTex, color: '#92400E', roughness: 0.78 })
      );
      shieldDisc.rotation.z = Math.PI / 2;
      const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.022, 8, 22), chromeMat);
      shieldRim.rotation.y = Math.PI / 2;
      const shieldBoss = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), chromeMat);
      shieldBoss.scale.set(0.55, 1, 1);
      shieldBoss.position.x = -0.02;
      shieldMesh.add(shieldDisc, shieldRim, shieldBoss);
      shieldMesh.position.set(-0.08, -0.46, 0.08);
      shieldMesh.visible = false;
      leftArm.add(shieldMesh);

      // Right-hand Equipped Tools & Weapons
      const handAnchor = new THREE.Group();
      handAnchor.position.set(0, -0.56, 0.09);
      rightArm.add(handAnchor);

      const woodHandleMat = new THREE.MeshStandardMaterial({ map: barkTex, color: '#92400E', roughness: 0.85 });
      const metalBladeMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.9, roughness: 0.18 });
      const leatherGripMat = new THREE.MeshStandardMaterial({ color: '#451A03', roughness: 0.9 });

      const makeAxe = () => {
        const g = new THREE.Group();
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.6, 10), woodHandleMat);
        shaft.rotation.x = Math.PI / 2;
        shaft.position.z = 0.23;
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 10), leatherGripMat);
        grip.rotation.x = Math.PI / 2;
        grip.position.z = 0.04;
        const collar = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.075, 0.08), jointMat);
        collar.position.set(0, 0.01, 0.48);
        const blade = new THREE.Mesh(axeBladeGeo, metalBladeMat);
        blade.position.set(0, 0.085, 0.48);
        blade.rotation.x = Math.PI / 2;
        g.add(shaft, grip, collar, blade);
        handAnchor.add(g);
        return g;
      };
      const makePickaxe = () => {
        const g = new THREE.Group();
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.58, 10), woodHandleMat);
        shaft.rotation.x = Math.PI / 2;
        shaft.position.z = 0.22;
        const hub = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.065), jointMat);
        hub.position.set(0, 0, 0.47);
        const tineUp = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.2, 6), metalBladeMat);
        tineUp.position.set(0, 0.12, 0.45);
        tineUp.rotation.x = 0.25;
        const tineDown = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.2, 6), metalBladeMat);
        tineDown.position.set(0, -0.12, 0.45);
        tineDown.rotation.x = Math.PI - 0.25;
        g.add(shaft, hub, tineUp, tineDown);
        handAnchor.add(g);
        return g;
      };
      const makeSpear = () => {
        const g = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.023, 1.18, 10), woodHandleMat);
        pole.rotation.x = Math.PI / 2;
        pole.position.z = 0.36;
        const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.026, 0.08, 10), chromeMat);
        ferrule.rotation.x = Math.PI / 2;
        ferrule.position.z = 0.92;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.24, 6), metalBladeMat);
        tip.scale.set(0.55, 1, 1.1);
        tip.rotation.x = Math.PI / 2;
        tip.position.z = 1.04;
        g.add(pole, ferrule, tip);
        handAnchor.add(g);
        return g;
      };
      const makeBlade = () => {
        const g = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.16, 8), leatherGripMat);
        hilt.rotation.x = Math.PI / 2;
        hilt.position.z = 0.04;
        const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), chromeMat);
        pommel.position.z = -0.045;
        const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.16, 0.028), chromeMat);
        crossguard.position.z = 0.125;
        const blade = new THREE.Mesh(crystalBladeGeo, crystalMat);
        blade.position.z = 0.135;
        g.add(hilt, pommel, crossguard, blade);
        handAnchor.add(g);
        return g;
      };
      const makePistol = () => {
        const g = new THREE.Group();
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.13, 0.056), jointMat);
        grip.position.set(0, -0.04, 0.04);
        grip.rotation.x = 0.25;
        const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.068, 0.24), metalBladeMat);
        receiver.position.set(0, 0.032, 0.13);
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.14, 10), jointMat);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 0.036, 0.28);
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(0.02, 0.018, 0.22),
          new THREE.MeshBasicMaterial({ color: '#38BDF8' })
        );
        rail.position.set(0, 0.072, 0.15);
        g.add(grip, receiver, barrel, rail);
        handAnchor.add(g);
        return g;
      };

      const handTools = {
        axe: makeAxe(),
        pickaxe: makePickaxe(),
        spear: makeSpear(),
        crystal_blade: makeBlade(),
        pistol: makePistol(),
      };
      Object.values(handTools).forEach((t) => {
        t.visible = false;
      });

      const head = new THREE.Group();
      head.position.set(0, 1.54, 0);
      const neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.1, 14), jointMat);
      neckCollar.position.y = -0.15;
      head.add(neckCollar);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.185, 22, 18), shellMat);
      skull.scale.set(0.95, 1.05, 1.08);
      head.add(skull);
      const browCrest = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.014, 8, 22, Math.PI * 0.72), chromeMat);
      browCrest.rotation.x = Math.PI / 2;
      browCrest.rotation.z = -Math.PI * 0.36;
      browCrest.position.set(0, 0.065, 0.02);
      head.add(browCrest);
      const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.182, 0.182, 0.068, 24, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
        glowMat
      );
      visor.position.set(0, 0.02, 0.022);
      head.add(visor);
      [-0.175, 0.175].forEach((ex) => {
        const earPod = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.04, 12), jointMat);
        earPod.rotation.z = Math.PI / 2;
        earPod.position.set(ex, 0.01, -0.02);
        head.add(earPod);
        const antenna = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.09, 4, 6), chromeMat);
        antenna.position.set(ex * 1.12, 0.08, -0.03);
        head.add(antenna);
      });
      group.add(head);

      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 8, 36), haloMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 1.84, 0);
      group.add(halo);

      scene.add(group);
      return {
        group,
        leftLeg,
        rightLeg,
        leftArm,
        rightArm,
        torso,
        head,
        halo,
        haloMat,
        armorOverlayGroup,
        armorPlateMat,
        shieldMesh,
        handTools,
      };
    };

    const agentRigs: Record<ShivaAgentId, AnimatedActorRig> = {
      archi: buildAgentRig(),
    };

    // Shot tracer beam + muzzle flash sphere for pistol shots
    const tracerGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 1, 1),
    ]);
    const tracerLine = new THREE.Line(
      tracerGeo,
      new THREE.LineBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.9 })
    );
    tracerLine.visible = false;
    scene.add(tracerLine);

    const muzzleFlash = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshBasicMaterial({
        color: '#BAE6FD',
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    muzzleFlash.visible = false;
    scene.add(muzzleFlash);

    // --- WILDLIFE ---
    const animalGroups = new Map<string, THREE.Group>();
    const sharedWildlifeGeos = createSharedWildlifeGeometries();
    const sharedWildlifeGeoSet = new Set<THREE.BufferGeometry>(Object.values(sharedWildlifeGeos));

    // --- WEATHER PARTICLES ---
    const precipCount = 600;
    const precipPos = new Float32Array(precipCount * 3);
    for (let i = 0; i < precipCount; i++) {
      precipPos[i * 3] = (Math.random() - 0.5) * 44;
      precipPos[i * 3 + 1] = Math.random() * 18;
      precipPos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const precipGeo = new THREE.BufferGeometry();
    precipGeo.setAttribute('position', new THREE.BufferAttribute(precipPos, 3));
    const precipMat = new THREE.PointsMaterial({ color: '#E0F2FE', size: 0.16, transparent: true, opacity: 0.75 });
    const precipPoints = new THREE.Points(precipGeo, precipMat);
    precipPoints.frustumCulled = false;
    scene.add(precipPoints);

    // --- AMBIENT FIREFLIES (NIGHT) / POLLEN & PETALS (DAY) ---
    const moteCount = 85;
    const motePos = new Float32Array(moteCount * 3);
    const moteBase = new Float32Array(moteCount * 3);
    const motePhase = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      const mx = (Math.random() - 0.5) * 24;
      const mz = (Math.random() - 0.5) * 24;
      const my = groundHeightAt(mx, mz) + 0.55 + Math.random() * 2.8;
      motePos[i * 3] = mx;
      motePos[i * 3 + 1] = my;
      motePos[i * 3 + 2] = mz;
      moteBase[i * 3] = mx;
      moteBase[i * 3 + 1] = my;
      moteBase[i * 3 + 2] = mz;
      motePhase[i] = Math.random() * Math.PI * 2;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: '#FDE047',
      size: 0.24,
      map: glowSpriteTex,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const motePoints = new THREE.Points(moteGeo, moteMat);
    scene.add(motePoints);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    const skyHorizonColor = new THREE.Color();
    const skyZenithColor = new THREE.Color();
    const seasonFoliage = new THREE.Color();
    const activeIds = new Set<string>();
    const activeStructIds = new Set<string>();
    let lastSeasonApplied: ShivaSeason | null = null;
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

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const {
        agents: liveAgents,
        animals: liveAnimals,
        worldNodes: liveNodes,
        structures: liveStructs,
        equipment: liveEquip,
        infection: liveInf,
        environment: env,
        focusAgentId: focus,
      } = liveDataRef.current;

      // 1. Sky, Sun, Clouds & Water
      const tNorm = ((env.timeOfDay % 24) / 24) * Math.PI * 2;
      const sunElevation = -Math.cos(tNorm);
      const sunX = Math.sin(tNorm) * 26;
      const sunY = Math.max(-8, sunElevation * 28);
      sunLight.position.set(sunX, sunY, 14);
      skyUniforms.uSunDir.value.set(sunX, Math.max(1.5, sunY), 14).normalize();

      waterNormalTex.offset.y -= delta * 0.18;
      waterNormalTex.offset.x += Math.sin(elapsed * 0.4) * delta * 0.03;

      const dayFactor = THREE.MathUtils.clamp((sunElevation + 0.25) / 1.25, 0, 1);
      if (env.weather === 'mist') {
        skyHorizonColor.set('#94A3B8').lerp(new THREE.Color('#F1F5F9'), 0.45 + dayFactor * 0.5);
        skyZenithColor.set('#64748B').lerp(new THREE.Color('#CBD5E1'), 0.45 + dayFactor * 0.5);
      } else if (env.weather === 'rain') {
        skyHorizonColor.set('#64748B').lerp(new THREE.Color('#E2E8F0'), 0.4 + dayFactor * 0.55);
        skyZenithColor.set('#475569').lerp(new THREE.Color('#94A3B8'), 0.4 + dayFactor * 0.55);
      } else if (env.weather === 'snow') {
        skyHorizonColor.set('#CBD5E1').lerp(new THREE.Color('#FFFFFF'), 0.5 + dayFactor * 0.5);
        skyZenithColor.set('#94A3B8').lerp(new THREE.Color('#E2E8F0'), 0.5 + dayFactor * 0.5);
      } else {
        skyHorizonColor.set('#1E293B').lerp(new THREE.Color('#F0F9FF'), 0.18 + dayFactor * 0.82);
        skyZenithColor.set('#0F172A').lerp(new THREE.Color('#7DD3FC'), 0.18 + dayFactor * 0.82);
      }

      skyUniforms.uHorizonColor.value.copy(skyHorizonColor);
      skyUniforms.uZenithColor.value.copy(skyZenithColor);
      skyUniforms.uDayFactor.value = dayFactor;
      skyUniforms.uTime.value = elapsed;
      (scene.background as THREE.Color).copy(skyHorizonColor);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(skyHorizonColor);
        scene.fog.density = env.weather === 'mist' ? 0.028 : env.weather === 'clear' ? 0.011 : 0.019;
      }
      sunLight.intensity = 0.55 + dayFactor * 1.5;
      hemiLight.intensity = 0.65 + dayFactor * 0.6;

      // Auto-glow wooden lantern posts & crystal cavern as night falls
      const nightGlow = 1.0 - dayFactor;
      lanternGlassMat.emissiveIntensity = 0.25 + nightGlow * 2.2;
      for (const pl of lanternLights) {
        pl.intensity = nightGlow * 3.8;
      }
      crystalMat.emissiveIntensity = 0.75 + nightGlow * 1.35 + Math.sin(elapsed * 2.2) * 0.15;

      // Floating fireflies at dusk/night, gentle pollen/petals in daytime
      const mAttr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < moteCount; i++) {
        const ph = motePhase[i];
        mAttr.setXYZ(
          i,
          moteBase[i * 3] + Math.sin(elapsed * 0.55 + ph) * 0.65,
          moteBase[i * 3 + 1] + Math.cos(elapsed * 0.85 + ph * 1.3) * 0.35,
          moteBase[i * 3 + 2] + Math.cos(elapsed * 0.5 + ph * 0.8) * 0.65
        );
      }
      mAttr.needsUpdate = true;
      if (nightGlow > 0.38) {
        moteMat.color.set('#FDE047');
        moteMat.size = 0.28;
        moteMat.opacity = THREE.MathUtils.clamp((nightGlow - 0.3) * 1.4, 0, 0.92);
      } else {
        moteMat.color.set(env.season === 'spring' ? '#FBCFE8' : env.season === 'autumn' ? '#FDBA74' : '#FEF9C3');
        moteMat.size = 0.15;
        moteMat.opacity = 0.42;
      }

      for (const cl of cloudClusters) {
        cl.group.position.x += cl.speed * delta;
        if (cl.group.position.x > 46) cl.group.position.x = -46;
      }

      worldEnrichment.update(elapsed, delta, env.season, nightGlow);

      // 2. Seasons
      if (lastSeasonApplied !== env.season) {
        lastSeasonApplied = env.season;
        applyTerrainSeasonColors(env.season);
        for (let i = 0; i < placed; i++) {
          const tp = treePositions[i];
          if (env.season === 'spring') seasonFoliage.set('#22C55E').offsetHSL(tp.tint * 0.4, 0, 0);
          else if (env.season === 'summer') seasonFoliage.set('#15803D').offsetHSL(tp.tint * 0.2, 0, -0.04);
          else if (env.season === 'autumn') seasonFoliage.set('#D97706').offsetHSL(tp.tint * 0.6, 0, 0);
          else seasonFoliage.set('#CBD5E1').offsetHSL(0, 0, -tp.tint * 0.5);
          canopyLowerInst.setColorAt(i, seasonFoliage);
          canopyMid1Inst.setColorAt(i, seasonFoliage);
          canopyMid2Inst.setColorAt(i, seasonFoliage);
          canopyTopInst.setColorAt(i, seasonFoliage);
        }
        [canopyLowerInst, canopyMid1Inst, canopyMid2Inst, canopyTopInst].forEach((inst) => {
          if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        });

        for (let f = 0; f < floraPlaced; f++) {
          const fs = floraSeeds[f];
          if (env.season === 'spring') {
            seasonFoliage.set(fs.isBlossom ? '#F472B6' : '#4ADE80').offsetHSL(fs.tint * 0.3, 0, 0);
          } else if (env.season === 'summer') {
            seasonFoliage.set(fs.isBlossom ? '#FACC15' : '#16A34A').offsetHSL(fs.tint * 0.2, 0, 0);
          } else if (env.season === 'autumn') {
            seasonFoliage.set(fs.isBlossom ? '#EA580C' : '#CA8A04').offsetHSL(fs.tint * 0.3, 0, -0.04);
          } else {
            seasonFoliage.set('#E2E8F0').offsetHSL(0, 0, -fs.tint * 0.2);
          }
          floraInst.setColorAt(f, seasonFoliage);
        }
        if (floraInst.instanceColor) floraInst.instanceColor.needsUpdate = true;
      }

      // 3. Precipitation
      precipPoints.visible = env.weather === 'rain' || env.weather === 'snow';
      if (precipPoints.visible) {
        const isRain = env.weather === 'rain';
        precipMat.size = isRain ? 0.14 : 0.22;
        precipMat.color.set(isRain ? '#7DD3FC' : '#F8FAFC');
        const speedY = isRain ? 14.5 : 2.6;
        const pAttr = precipGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < precipCount; i++) {
          let py = pAttr.getY(i) - speedY * delta;
          if (py < 0) py = 18;
          pAttr.setY(i, py);
        }
        pAttr.needsUpdate = true;
      }

      // 4. Synchronize Dynamic Resource Nodes (depleted vs active)
      for (const node of liveNodes) {
        let pair = worldNodeMeshes.get(node.id);
        if (!pair) {
          pair = buildResourceNodeGroup(node);
          worldNodeMeshes.set(node.id, pair);
        }
        pair.full.visible = !node.depleted;
        pair.stump.visible = node.depleted;
      }

      // 5. Synchronize Built Structures
      activeStructIds.clear();
      for (const st of liveStructs) {
        activeStructIds.add(st.id);
        let g = structureMeshes.get(st.id);
        if (!g) {
          g = buildStructureGroup(st);
          structureMeshes.set(st.id, g);
        }
        if (st.kind === 'campfire') {
          const fl = g.getObjectByName('campfire_flame');
          if (fl) {
            fl.scale.set(1 + Math.sin(elapsed * 12) * 0.12, 1 + Math.cos(elapsed * 15) * 0.18, 1);
          }
          const emb = g.getObjectByName('campfire_embers') as THREE.Points | undefined;
          if (emb) {
            const eAttr = emb.geometry.getAttribute('position') as THREE.BufferAttribute;
            const seeds = emb.userData.seeds as Float32Array;
            for (let ei = 0; ei < eAttr.count; ei++) {
              const p = (elapsed * 0.55 + seeds[ei]) % 1;
              eAttr.setXYZ(
                ei,
                Math.sin(elapsed * 3.1 + ei * 1.9) * (0.12 + p * 0.18),
                0.28 + p * 1.65,
                Math.cos(elapsed * 2.6 + ei * 2.3) * (0.12 + p * 0.18)
              );
            }
            eAttr.needsUpdate = true;
          }
        }
        if (st.kind === 'auto_turret') {
          const hd = g.getObjectByName('turret_head');
          if (hd) hd.rotation.y = elapsed * 0.7;
        }
      }
      for (const [sid, g] of structureMeshes.entries()) {
        if (!activeStructIds.has(sid)) {
          scene.remove(g);
          disposeObjectTree(g);
          structureMeshes.delete(sid);
        }
      }

      // 6. Synchronize ARCHI Actor + Gear + Pistol Shot Tracer
      const agent = liveAgents.archi;
      const rig = agentRigs.archi;
      if (agent && rig) {
        const targetY = groundHeightAt(agent.position.x, agent.position.z);
        rig.group.position.x = THREE.MathUtils.damp(rig.group.position.x, agent.position.x, 8, delta);
        rig.group.position.z = THREE.MathUtils.damp(rig.group.position.z, agent.position.z, 8, delta);
        rig.group.position.y = THREE.MathUtils.damp(rig.group.position.y, targetY, 8, delta);
        rig.group.rotation.y = agent.headingRad;

        // Armor visibility & color tier
        rig.armorOverlayGroup.visible = liveEquip.armorTier > 0;
        if (liveEquip.armorTier === 1) rig.armorPlateMat.color.set('#92400E');
        else if (liveEquip.armorTier === 2) rig.armorPlateMat.color.set('#475569');
        else if (liveEquip.armorTier === 3) rig.armorPlateMat.color.set('#0EA5E9');
        rig.shieldMesh.visible = liveEquip.shieldEquipped;

        // Hand weapon/tool visibility
        Object.entries(rig.handTools).forEach(([k, mesh]) => {
          mesh.visible = k === liveEquip.weaponType;
        });

        // Infection status ring warning
        if (liveInf.status !== 'healthy') {
          rig.haloMat.color.set('#F59E0B');
          rig.haloMat.emissive.set('#D97706');
        } else {
          rig.haloMat.color.set('#2563EB');
          rig.haloMat.emissive.set('#38BDF8');
        }

        // First-person visibility adjustment
        rig.group.visible = focus !== 'first_person';

        const isSeated = agent.activityState === 'seated_thinking' || agent.activityState === 'conversing';
        const isSleeping = agent.activityState === 'sleeping';
        const isWorking =
          agent.activityState === 'gathering' ||
          agent.activityState === 'building' ||
          agent.activityState === 'crafting' ||
          agent.activityState === 'fighting' ||
          agent.activityState === 'hunting';
        const isMoving =
          agent.activityState === 'exploring' ||
          agent.activityState === 'retreating' ||
          agent.activityState === 'seeking_stump' ||
          agent.activityState === 'foraging';

        if (isSleeping) {
          rig.group.rotation.x = THREE.MathUtils.damp(rig.group.rotation.x, -Math.PI * 0.42, 6, delta);
          rig.torso.position.y = THREE.MathUtils.damp(rig.torso.position.y, 0.45, 6, delta);
        } else {
          rig.group.rotation.x = THREE.MathUtils.damp(rig.group.rotation.x, 0, 8, delta);
          if (isSeated) {
            rig.torso.position.y = THREE.MathUtils.damp(rig.torso.position.y, 0.72, 7, delta);
            rig.head.position.y = THREE.MathUtils.damp(rig.head.position.y, 1.26, 7, delta);
            rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, -1.15, 7, delta);
            rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -1.15, 7, delta);
            rig.leftArm.rotation.x = -0.55;
            rig.rightArm.rotation.x = -0.55 + Math.sin(elapsed * 2.4) * 0.12;
          } else {
            rig.torso.position.y = THREE.MathUtils.damp(rig.torso.position.y, 1.0, 7, delta);
            rig.head.position.y = THREE.MathUtils.damp(rig.head.position.y, 1.54, 7, delta);
            if (isWorking) {
              rig.rightArm.rotation.x =
                liveEquip.weaponType === 'pistol'
                  ? -1.45 + Math.sin(elapsed * 8) * 0.08
                  : -0.9 + Math.sin(elapsed * 11) * 0.65;
              rig.leftArm.rotation.x = -0.45;
              rig.leftLeg.rotation.x = 0.15;
              rig.rightLeg.rotation.x = -0.15;
            } else if (isMoving) {
              const strideFreq =
                agent.activityState === 'retreating' || agent.activityState === 'seeking_stump' ? 9.5 : 5.8;
              const swing = Math.sin(elapsed * strideFreq) * 0.55;
              rig.leftLeg.rotation.x = swing;
              rig.rightLeg.rotation.x = -swing;
              rig.leftArm.rotation.x = -swing * 0.8;
              rig.rightArm.rotation.x = swing * 0.8;
            } else {
              rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 6, delta);
              rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 6, delta);
              rig.leftArm.rotation.x = Math.sin(elapsed * 1.4) * 0.08;
              rig.rightArm.rotation.x = -Math.sin(elapsed * 1.4) * 0.08;
            }
          }
        }
        rig.halo.rotation.z += delta * 0.9;

        // Pistol tracer beam & muzzle flash (340ms visual pulse)
        if (liveEquip.lastShotAt && liveEquip.lastShotTarget && Date.now() - liveEquip.lastShotAt < 340) {
          const tgtY = groundHeightAt(liveEquip.lastShotTarget.x, liveEquip.lastShotTarget.z) + 0.55;
          const pArr = tracerGeo.attributes.position as THREE.BufferAttribute;
          const fx = rig.group.position.x + Math.sin(agent.headingRad) * 0.45;
          const fz = rig.group.position.z + Math.cos(agent.headingRad) * 0.45;
          pArr.setXYZ(0, fx, rig.group.position.y + 1.18, fz);
          pArr.setXYZ(1, liveEquip.lastShotTarget.x, tgtY, liveEquip.lastShotTarget.z);
          pArr.needsUpdate = true;
          tracerLine.visible = true;
          muzzleFlash.position.set(fx, rig.group.position.y + 1.18, fz);
          muzzleFlash.scale.setScalar(0.85 + Math.sin(elapsed * 45) * 0.3);
          muzzleFlash.visible = true;
        } else {
          tracerLine.visible = false;
          muzzleFlash.visible = false;
        }
      }

      // 7. Synchronize Wildlife
      activeIds.clear();
      for (const animal of liveAnimals) {
        if (!animal.alive) continue;
        activeIds.add(animal.id);
        let g = animalGroups.get(animal.id);
        if (!g) {
          g = buildWildlifeModel(animal, sharedWildlifeGeos);
          scene.add(g);
          animalGroups.set(animal.id, g);
        }
        const gy = groundHeightAt(animal.x, animal.z);
        const yExtra =
          animal.species === 'bird'
            ? 3.8 + Math.sin(elapsed * 2 + animal.x) * 0.45
            : animal.species === 'hare' && animal.behavior === 'roaming'
            ? Math.abs(Math.sin(elapsed * 7)) * 0.16
            : 0;
        g.position.set(animal.x, gy + yExtra, animal.z);
        g.rotation.y = animal.headingRad;
        animateWildlifeModel(g, animal, elapsed);
      }
      for (const [id, group] of animalGroups.entries()) {
        if (!activeIds.has(id)) {
          scene.remove(group);
          disposeObjectTree(group, sharedWildlifeGeoSet);
          animalGroups.delete(id);
        }
      }

      // 8. Camera Follow Modes (including 1st-Person & Shelter)
      if (focus === 'first_person' && agent) {
        const ay = groundHeightAt(agent.position.x, agent.position.z) + 1.56;
        camera.position.set(agent.position.x, ay, agent.position.z);
        const lookX = agent.position.x + Math.sin(agent.headingRad) * 8;
        const lookZ = agent.position.z + Math.cos(agent.headingRad) * 8;
        controls.target.set(lookX, ay - 0.15, lookZ);
      } else if (focus === 'archi' && agent) {
        const ay = groundHeightAt(agent.position.x, agent.position.z) + 1.2;
        controls.target.x = THREE.MathUtils.damp(controls.target.x, agent.position.x, 4.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, ay, 4.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, agent.position.z, 4.5, delta);
      } else if (focus === 'stump') {
        controls.target.x = THREE.MathUtils.damp(controls.target.x, STUMP_POSITION.x, 4.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, stumpY + 0.8, 4.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, STUMP_POSITION.z, 4.5, delta);
      } else if (focus === 'shelter') {
        const sh = liveStructs.find((s) => s.kind === 'shelter') || liveStructs[0];
        if (sh) {
          const sy = groundHeightAt(sh.x, sh.z) + 0.9;
          controls.target.x = THREE.MathUtils.damp(controls.target.x, sh.x, 4.5, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, sy, 4.5, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, sh.z, 4.5, delta);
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
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      disposeSharedWildlifeGeometries(sharedWildlifeGeos);
      disposeObjectTree(scene);
      cleanupEnv();
      renderer.dispose();
    };
  }, []);

  const weatherOptions: Array<{ id: ShivaWeather; label: string }> = [
    { id: 'clear', label: tr('Ясно', 'Цэлмэг', 'Clear') },
    { id: 'mist', label: tr('Туман', 'Манан', 'Mist') },
    { id: 'rain', label: tr('Дождь', 'Бороо', 'Rain') },
    { id: 'snow', label: tr('Снег', 'Цас', 'Snow') },
  ];
  const seasonOptions: Array<{ id: ShivaSeason; label: string }> = [
    { id: 'spring', label: tr('Весна', 'Хавар', 'Spring') },
    { id: 'summer', label: tr('Лето', 'Зун', 'Summer') },
    { id: 'autumn', label: tr('Осень', 'Намар', 'Autumn') },
    { id: 'winter', label: tr('Зима', 'Өвөл', 'Winter') },
  ];

  const cameraButtons: Array<{ id: ShivaCameraFocus; label: string }> = [
    { id: 'archi', label: tr('От 3-го лица', '3-р биеэс', '3rd Person') },
    { id: 'first_person', label: tr('От 1-го лица', '1-р биеэс', '1st Person') },
    { id: 'stump', label: tr('Пенёк', 'Хожуул', 'Stump') },
    ...(structures.length > 0 ? [{ id: 'shelter' as const, label: tr('База', 'Бааз', 'Base') }] : []),
    { id: 'free', label: tr('Свободная', 'Чөлөөт', 'Free Cam') },
  ];

  const weaponLabelText =
    equipment.weaponType === 'pistol'
      ? `${tr('Пистолет', 'Гар буу', 'Pistol')} (${equipment.ammoCount})`
      : SHIVA_WEAPON_LABELS[equipment.weaponType][lang];

  return (
    <div className="relative w-full h-[640px] lg:h-[720px] rounded-2xl overflow-hidden border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] shadow-xs">
      <div ref={mountRef} className="w-full h-full" />

      {webGlUnavailable && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#F8FAFC] dark:bg-[#0B0C0E] text-[#0F172A] dark:text-[#F4F1EA]">
          <Trees className="w-10 h-10 text-[#1D4ED8] mb-2" />
          <p className="font-serif text-base font-semibold">
            {tr('3D-экосистема SHIVA (режим без WebGL)', 'SHIVA 3D экосистем (WebGL-гүй горим)', 'SHIVA 3D Ecosystem (Non-WebGL Mode)')}
          </p>
          <p className="text-xs text-[#64748B] dark:text-[#848077] mt-1 max-w-md">
            {tr(
              'Браузер временно ограничил WebGL-контекст. Симуляция жизни, крафт и диалог с Арчи продолжают работать в соседних вкладках.',
              'Хөтөч WebGL-ийг түр хязгаарлалаа. Амьдралын симуляци, бүтээл болон Арчитай харилцах яриа зэргэлдээ табууд дээр үргэлжлэн ажиллаж байна.',
              'Your browser temporarily restricted WebGL context. Life simulation, crafting, and ARCHI dialogue remain active in adjacent tabs.'
            )}
          </p>
        </div>
      )}

      {/* Minimal Top Bar */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3">
        <div className="pointer-events-auto px-4 py-2 rounded-xl bg-white/95 dark:bg-[#121418]/95 border border-[#E2E8F0] dark:border-[#262A33] shadow-sm text-xs text-slate-600 dark:text-[#B8B3A8] flex items-center gap-2.5">
          <span className="font-semibold text-slate-900 dark:text-[#F4F1EA] whitespace-nowrap">
            {tr('День', 'Өдөр', 'Day')} {environment.dayCount || 1}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-[#444A54]">·</span>
          <span className="font-mono text-blue-700 dark:text-blue-400 font-semibold tabular-nums whitespace-nowrap">
            {String(Math.floor(environment.timeOfDay)).padStart(2, '0')}:
            {String(Math.floor((environment.timeOfDay % 1) * 60)).padStart(2, '0')}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-[#444A54]">·</span>
          <span className="text-slate-700 dark:text-[#D5D0C5] truncate max-w-[210px]">{getLocalizedZoneName(agents.archi.currentZone, lang)}</span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/95 dark:bg-[#121418]/95 border border-[#E2E8F0] dark:border-[#262A33] shadow-sm">
          {cameraButtons.map((f) => (
            <button
              key={f.id}
              onClick={() => onChangeFocus(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                focusAgentId === f.id
                  ? 'bg-slate-900 dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] shadow-xs'
                  : 'text-slate-600 dark:text-[#B8B3A8] hover:text-slate-900 dark:hover:text-[#F4F1EA] hover:bg-slate-50 dark:hover:bg-[#1A1D23]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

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
            <span>{dockCollapsed ? tr('Управление миром', 'Ертөнцийн удирдлага', 'World Controls') : tr('Свернуть панель', 'Самбар хураах', 'Collapse')}</span>
          </button>
        </div>

        <div className="rounded-2xl bg-white/95 dark:bg-[#121418]/95 border border-[#E2E8F0] dark:border-[#262A33] shadow-md p-3.5 space-y-2.5 text-xs text-slate-700 dark:text-[#B8B3A8]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-[200px] flex-1">
              <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="text-[11px] text-slate-600 dark:text-[#B8B3A8] whitespace-nowrap font-medium">
                {tr('Время', 'Цаг', 'Time')}
              </span>
              <input
                type="range"
                min={0}
                max={23.9}
                step={0.1}
                value={environment.timeOfDay}
                onChange={(e) =>
                  onUpdateEnvironment({ timeOfDay: Number(e.target.value), autoCycleTime: false })
                }
                className="w-full accent-blue-600 cursor-pointer"
                aria-label={tr('Время суток', 'Өдрийн цаг', 'Time of Day')}
              />
              <button
                onClick={() => onUpdateEnvironment({ autoCycleTime: !environment.autoCycleTime })}
                className={`px-2.5 py-1 rounded-lg border text-[11px] whitespace-nowrap cursor-pointer transition-colors ${
                  environment.autoCycleTime
                    ? 'border-blue-200 dark:border-blue-500/40 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 font-medium'
                    : 'border-slate-200 dark:border-[#262A33] text-slate-500 dark:text-[#848077] bg-white dark:bg-[#0B0C0E] hover:text-slate-900 dark:hover:text-[#F4F1EA]'
                }`}
              >
                {environment.autoCycleTime ? tr('Авто', 'Авто', 'Auto') : tr('Пауза', 'Зогсолт', 'Paused')}
              </button>
            </div>

            <div className="flex items-center gap-1">
              {environment.weather === 'snow' ? (
                <Snowflake className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 mr-1" />
              ) : (
                <CloudRain className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 mr-1" />
              )}
              {weatherOptions.map((w) => (
                <button
                  key={w.id}
                  onClick={() => onUpdateEnvironment({ weather: w.id })}
                  className={`px-2.5 py-1 rounded-lg text-[11px] border whitespace-nowrap cursor-pointer transition-colors ${
                    environment.weather === w.id
                      ? 'border-blue-200 dark:border-blue-500/40 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                      : 'border-slate-200 dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] text-slate-600 dark:text-[#B8B3A8] hover:text-slate-900 dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <Trees className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 mr-1" />
              {seasonOptions.map((sOpt) => (
                <button
                  key={sOpt.id}
                  onClick={() => onUpdateEnvironment({ season: sOpt.id })}
                  className={`px-2.5 py-1 rounded-lg text-[11px] border whitespace-nowrap cursor-pointer transition-colors ${
                    environment.season === sOpt.id
                      ? 'border-slate-900 dark:border-[#F4F1EA] bg-slate-900 dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] font-medium'
                      : 'border-slate-200 dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] text-slate-600 dark:text-[#B8B3A8] hover:text-slate-900 dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {sOpt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] text-[11px] text-slate-500 dark:text-[#848077]">
            <span className="text-slate-700 dark:text-[#D5D0C5] font-medium truncate max-w-md">
              {tr('Арчи:', 'Арчи:', 'ARCHI:')} {agents.archi.activityLabel}
            </span>
            <span className="font-mono tabular-nums text-slate-600 dark:text-[#B8B3A8]">
              {tr('Построек', 'Барилга', 'Structures')}: {structures.length} · {tr('Зверей', 'Амьтад', 'Wildlife')}: {animals.filter((a) => a.alive).length} · {weaponLabelText}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
