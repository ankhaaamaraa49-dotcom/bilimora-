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
  createArmorPanelTexture,
  createBarkTexture,
  createRadialShadowTexture,
  createShivaStudioRenderer,
  createSkyDomeMaterial,
  createTerrainGrainTexture,
  createWaterNormalTexture,
  createWoodRingsTexture,
  disposeObjectTree,
  scheduleNextLoopFrame,
} from './shiva3dShared.ts';

export { STUMP_POSITION, groundHeightAt };

function createSweptWingGeometry(side: -1 | 1): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.055);
  shape.quadraticCurveTo(side * 0.17, 0.11, side * 0.39, -0.015);
  shape.quadraticCurveTo(side * 0.25, -0.09, 0, -0.075);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  return geo;
}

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

function createWolfTailGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.025, 0),
    new THREE.Vector2(0.068, 0.14),
    new THREE.Vector2(0.076, 0.28),
    new THREE.Vector2(0.036, 0.42),
    new THREE.Vector2(0.0, 0.48),
  ];
  return new THREE.LatheGeometry(profile, 12);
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
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);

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

    const { renderer, isSoftwareGl, envMap, cleanupEnv } = createShivaStudioRenderer(container);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#E0F2FE');
    scene.fog = new THREE.FogExp2('#E0F2FE', 0.013);
    scene.environment = envMap;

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
    for (let c = 0; c < 7; c++) {
      const cg = new THREE.Group();
      cg.position.set(-32 + c * 11, 15 + (c % 3) * 2.2, -22 + ((c * 13) % 24));
      for (let p = 0; p < 3 + (c % 2); p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(1.5 + (p % 2) * 0.55, 14, 12), cloudMat);
        puff.scale.set(1.6, 0.68, 1.15);
        puff.position.set((p - 1) * 1.45, (p % 2) * 0.35, ((p * 7) % 3 - 1) * 0.5);
        cg.add(puff);
      }
      cloudsGroup.add(cg);
      cloudClusters.push({ group: cg, speed: 0.35 + (c % 3) * 0.14 });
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
    const terrainSize = 104;
    const segments = 92;
    const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segments, segments);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const terrainHeights = new Float32Array(pos.count);
    const terrainRiverDist = new Float32Array(pos.count);

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = groundHeightAt(vx, vz);
      pos.setY(i, vy);
      terrainHeights[i] = vy;
      const riverCenterX = 2.5 * Math.sin(vz * 0.18) + 4.8;
      terrainRiverDist[i] = Math.abs(vx - riverCenterX);
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainGrain = createTerrainGrainTexture(renderer);
    const terrainMat = new THREE.MeshStandardMaterial({
      map: terrainGrain,
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.04,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    const colBank = new THREE.Color('#D6CFC2');
    const colValley = new THREE.Color();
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
          ? '#D99B4E'
          : '#E2E8F0';
      colValley.set(valleyHex);

      for (let i = 0; i < pos.count; i++) {
        const vy = terrainHeights[i];
        const rDist = terrainRiverDist[i];
        if (vy > 3.1) {
          const t = THREE.MathUtils.clamp((vy - 3.1) / 2.0, 0, 1);
          colTmp.copy(colRock).lerp(colSnow, t);
        } else if (vy > 1.35) {
          const t = THREE.MathUtils.clamp((vy - 1.35) / 1.75, 0, 1);
          colTmp.copy(colValley).lerp(colRock, t);
        } else if (rDist < 2.6 || vy < -0.05) {
          const t = THREE.MathUtils.clamp(Math.max(0, (rDist - 1.2) / 1.4), 0, 1);
          colTmp.copy(colBank).lerp(colValley, t);
        } else {
          colTmp.copy(colValley);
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
    const dummy = new THREE.Object3D();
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
    [
      { pos: [0, 0.6, 0.32], rot: [0.05, 0.1, 0], rad: 0.24, h: 1.25 },
      { pos: [-0.38, 0.45, 0.44], rot: [0.22, 0.3, 0.36], rad: 0.16, h: 0.86 },
      { pos: [0.36, 0.48, 0.4], rot: [-0.16, -0.2, -0.34], rad: 0.18, h: 0.95 },
    ].forEach((cs) => {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(cs.rad * 0.85, cs.rad, cs.h, 6), crystalMat);
      shaft.position.set(cs.pos[0], cs.pos[1], cs.pos[2]);
      shaft.rotation.set(cs.rot[0], cs.rot[1], cs.rot[2]);
      caveGroup.add(shaft);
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

    // --- DYNAMIC HARVESTABLE RESOURCE NODES ---
    const worldNodeMeshes = new Map<string, { full: THREE.Group; stump: THREE.Group }>();
    const buildResourceNodeGroup = (node: ShivaWorldNode): { full: THREE.Group; stump: THREE.Group } => {
      const full = new THREE.Group();
      const stump = new THREE.Group();
      const gy = groundHeightAt(node.x, node.z);
      full.position.set(node.x, gy, node.z);
      stump.position.set(node.x, gy, node.z);

      if (node.kind === 'tree') {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 1.6, 10), barkMat);
        trunk.position.y = 0.8;
        trunk.castShadow = true;
        full.add(trunk);
        const foliageMat = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.75 });
        [1.55, 2.2, 2.75].forEach((yOff, idx) => {
          const cone = new THREE.Mesh(createPineTierGeometry(1.1 - idx * 0.24, 1.2 - idx * 0.16), foliageMat);
          cone.position.y = yOff;
          cone.castShadow = true;
          full.add(cone);
        });
        const felled = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.28, 10), barkMat);
        felled.position.y = 0.14;
        stump.add(felled);
      } else if (node.kind === 'stone_ore' || node.kind === 'iron_ore') {
        const isIron = node.kind === 'iron_ore';
        const mat = new THREE.MeshStandardMaterial({
          color: isIron ? '#475569' : '#94A3B8',
          roughness: isIron ? 0.45 : 0.85,
          metalness: isIron ? 0.65 : 0.1,
        });
        const ore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), mat);
        ore.position.y = 0.34;
        ore.castShadow = true;
        full.add(ore);
        if (isIron) {
          const vein = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.24, 0),
            new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.8, roughness: 0.25 })
          );
          vein.position.set(0.22, 0.42, 0.22);
          full.add(vein);
        }
        const rubble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), mat);
        rubble.position.y = 0.08;
        stump.add(rubble);
      } else if (node.kind === 'berry_bush' || node.kind === 'herb_patch') {
        const isBerry = node.kind === 'berry_bush';
        const bush = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.38, 1),
          new THREE.MeshStandardMaterial({ color: isBerry ? '#16A34A' : '#10B981', roughness: 0.78 })
        );
        bush.scale.set(1.2, 0.75, 1.2);
        bush.position.y = 0.24;
        full.add(bush);
        const dotMat = new THREE.MeshStandardMaterial({ color: isBerry ? '#EF4444' : '#A855F7', roughness: 0.4 });
        [
          [0.18, 0.36, 0.2],
          [-0.2, 0.34, 0.14],
          [0.04, 0.42, -0.18],
        ].forEach(([dx, dy, dz]) => {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), dotMat);
          dot.position.set(dx, dy, dz);
          full.add(dot);
        });
      } else if (node.kind === 'crystal_vein') {
        const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.85, 6), crystalMat);
        c1.position.y = 0.42;
        full.add(c1);
        const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.6, 6), crystalMat);
        c2.position.set(0.22, 0.3, 0.12);
        c2.rotation.z = -0.35;
        full.add(c2);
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

      if (st.kind === 'campfire') {
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), rockMat);
          stone.position.set(Math.cos(ang) * 0.42, 0.08, Math.sin(ang) * 0.42);
          g.add(stone);
        }
        [-0.4, 0.4].forEach((r) => {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.72, 8), darkWoodMat);
          log.rotation.z = Math.PI / 2;
          log.rotation.y = r;
          log.position.y = 0.09;
          g.add(log);
        });
        const flameMat = new THREE.MeshBasicMaterial({ color: '#F97316' });
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.56, 8), flameMat);
        flame.position.y = 0.34;
        flame.name = 'campfire_flame';
        g.add(flame);
        const emberLight = new THREE.PointLight('#FB923C', 1.5, 7);
        emberLight.position.y = 0.6;
        g.add(emberLight);
      } else if (st.kind === 'workbench') {
        const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.75), timberMat);
        top.position.y = 0.72;
        top.castShadow = true;
        g.add(top);
        [
          [-0.52, -0.28],
          [0.52, -0.28],
          [-0.52, 0.28],
          [0.52, 0.28],
        ].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.1), darkWoodMat);
          leg.position.set(lx, 0.35, lz);
          g.add(leg);
        });
        const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.2), steelMat);
        anvil.position.set(-0.28, 0.87, 0);
        g.add(anvil);
      } else if (st.kind === 'shelter' || st.kind === 'workshop') {
        const isWork = st.kind === 'workshop';
        const w = isWork ? 2.6 : 2.1;
        const h = isWork ? 1.75 : 1.45;
        const d = isWork ? 2.3 : 1.9;
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          isWork ? steelMat : timberMat
        );
        base.position.y = h * 0.5;
        base.castShadow = true;
        base.receiveShadow = true;
        g.add(base);
        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(w * 0.82, 0.95, 4),
          new THREE.MeshStandardMaterial({ color: isWork ? '#1E293B' : '#991B1B', roughness: 0.75 })
        );
        roof.rotation.y = Math.PI / 4;
        roof.position.y = h + 0.45;
        roof.castShadow = true;
        g.add(roof);
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.95, 0.08), darkWoodMat);
        door.position.set(0, 0.48, d * 0.5 + 0.02);
        g.add(door);
        const lantern = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 10, 8),
          new THREE.MeshBasicMaterial({ color: '#FDE047' })
        );
        lantern.position.set(0.55, 1.05, d * 0.5 + 0.08);
        g.add(lantern);
      } else if (st.kind === 'auto_turret') {
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 0.95, 8), steelMat);
        stand.position.y = 0.48;
        g.add(stand);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 0.55), steelMat);
        head.position.y = 1.05;
        head.name = 'turret_head';
        g.add(head);
        const barrel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.06, 0.55, 10),
          new THREE.MeshStandardMaterial({ color: '#0EA5E9', emissive: '#0284C7', emissiveIntensity: 0.8 })
        );
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 1.05, 0.42);
        g.add(barrel);
      } else {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.65, 0.65), timberMat);
        crate.position.y = 0.34;
        crate.castShadow = true;
        g.add(crate);
      }

      scene.add(g);
      return g;
    };

    const shadowTex = createRadialShadowTexture();
    const armorPanelTex = createArmorPanelTexture(renderer);

    // --- ARCHI ACTOR WITH DYNAMIC ARMOR, SHIELD, TOOLS & PISTOL ---
    const buildAgentRig = (): AnimatedActorRig => {
      const group = new THREE.Group();
      const shellMat = new THREE.MeshPhysicalMaterial({
        color: '#F8FAFC',
        map: armorPanelTex,
        roughness: 0.2,
        metalness: 0.2,
        clearcoat: 0.95,
      });
      const jointMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.32, metalness: 0.85 });
      const chromeMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.12, metalness: 0.94 });
      const glowMat = new THREE.MeshStandardMaterial({
        color: '#2563EB',
        emissive: new THREE.Color('#38BDF8'),
        emissiveIntensity: 1.25,
        roughness: 0.16,
      });
      const haloMat = glowMat.clone();
      const armorPlateMat = new THREE.MeshPhysicalMaterial({
        color: '#92400E',
        roughness: 0.35,
        metalness: 0.55,
        clearcoat: 0.6,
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

      // Armor overlay vest (toggled by equipment.armorTier)
      const armorOverlayGroup = new THREE.Group();
      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.34), armorPlateMat);
      chestPlate.position.set(0, 0.12, 0.01);
      armorOverlayGroup.add(chestPlate);
      [-0.27, 0.27].forEach((sx) => {
        const shoulderArmor = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), armorPlateMat);
        shoulderArmor.position.set(sx, 0.24, 0);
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
        const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.18, 6, 10), shellMat);
        forearm.position.set(0, -0.42, 0.02);
        forearm.rotation.x = -0.12;
        armPivot.add(forearm);
        const gauntlet = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), jointMat);
        gauntlet.scale.set(0.88, 1.25, 0.95);
        gauntlet.position.set(0, -0.56, 0.04);
        armPivot.add(gauntlet);
        group.add(armPivot);
        return armPivot;
      };

      const leftArm = makeArm(-1);
      const rightArm = makeArm(1);

      // Left-hand Wooden Shield
      const shieldMesh = new THREE.Group();
      const shieldDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14),
        new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.8 })
      );
      shieldDisc.rotation.z = Math.PI / 2;
      const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 20), chromeMat);
      shieldRim.rotation.y = Math.PI / 2;
      shieldMesh.add(shieldDisc, shieldRim);
      shieldMesh.position.set(-0.08, -0.46, 0.08);
      shieldMesh.visible = false;
      leftArm.add(shieldMesh);

      // Right-hand Equipped Tools & Weapons
      const handAnchor = new THREE.Group();
      handAnchor.position.set(0, -0.56, 0.09);
      rightArm.add(handAnchor);

      const woodHandleMat = new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.85 });
      const metalBladeMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.88, roughness: 0.22 });

      const makeAxe = () => {
        const g = new THREE.Group();
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.56, 8), woodHandleMat);
        shaft.rotation.x = Math.PI / 2;
        shaft.position.z = 0.22;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.14), metalBladeMat);
        head.position.set(0, 0.04, 0.44);
        g.add(shaft, head);
        handAnchor.add(g);
        return g;
      };
      const makePickaxe = () => {
        const g = new THREE.Group();
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.56, 8), woodHandleMat);
        shaft.rotation.x = Math.PI / 2;
        shaft.position.z = 0.22;
        const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.05), metalBladeMat);
        crossbar.position.set(0, 0, 0.46);
        g.add(shaft, crossbar);
        handAnchor.add(g);
        return g;
      };
      const makeSpear = () => {
        const g = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 1.15, 8), woodHandleMat);
        pole.rotation.x = Math.PI / 2;
        pole.position.z = 0.36;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 6), metalBladeMat);
        tip.rotation.x = Math.PI / 2;
        tip.position.z = 0.98;
        g.add(pole, tip);
        handAnchor.add(g);
        return g;
      };
      const makeBlade = () => {
        const g = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.16, 8), jointMat);
        hilt.rotation.x = Math.PI / 2;
        hilt.position.z = 0.06;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.075, 0.56), metalBladeMat);
        blade.position.z = 0.42;
        g.add(hilt, blade);
        handAnchor.add(g);
        return g;
      };
      const makePistol = () => {
        const g = new THREE.Group();
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.06), jointMat);
        grip.position.set(0, -0.04, 0.04);
        grip.rotation.x = 0.25;
        const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.065, 0.28), metalBladeMat);
        barrel.position.set(0, 0.03, 0.16);
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(0.022, 0.02, 0.24),
          new THREE.MeshBasicMaterial({ color: '#38BDF8' })
        );
        rail.position.set(0, 0.068, 0.16);
        g.add(grip, barrel, rail);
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
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.185, 22, 18), shellMat);
      skull.scale.set(0.95, 1.05, 1.08);
      head.add(skull);
      const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.068, 24, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
        glowMat
      );
      visor.position.set(0, 0.02, 0.022);
      head.add(visor);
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

    // Shot tracer beam for pistol shots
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

    // --- WILDLIFE ---
    const animalGroups = new Map<string, THREE.Group>();
    const wingGeoL = createSweptWingGeometry(-1);
    const wingGeoR = createSweptWingGeometry(1);
    const wolfTailGeo = createWolfTailGeometry();

    const buildAnimalMesh = (a: ShivaAnimalState): THREE.Group => {
      const g = new THREE.Group();
      const darkEyeMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.15, metalness: 0.2 });

      if (a.species === 'deer') {
        const coat = new THREE.MeshStandardMaterial({ color: '#9A6338', roughness: 0.82 });
        const antlerMat = new THREE.MeshStandardMaterial({ color: '#D6B88D', roughness: 0.7 });
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.56, 8, 14), coat);
        body.rotation.x = Math.PI / 2;
        body.position.y = 0.64;
        g.add(body);
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.44, 10), coat);
        neck.position.set(0, 0.96, 0.34);
        neck.rotation.x = 0.4;
        g.add(neck);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), coat);
        head.scale.set(0.82, 0.85, 1.32);
        head.position.set(0, 1.18, 0.48);
        g.add(head);
        [-1, 1].forEach((sx) => {
          const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.36, 8), antlerMat);
          antler.position.set(sx * 0.12, 1.4, 0.42);
          antler.rotation.z = sx * -0.42;
          g.add(antler);
        });
        [-0.13, 0.13].forEach((lx) => {
          [-0.28, 0.28].forEach((lz) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.026, 0.56, 8), coat);
            leg.position.set(lx, 0.28, lz);
            g.add(leg);
          });
        });
      } else if (a.species === 'hare') {
        const fur = new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.9 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), fur);
        body.scale.set(0.88, 0.84, 1.28);
        body.position.y = 0.2;
        g.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), fur);
        head.position.set(0, 0.34, 0.22);
        g.add(head);
        [-0.05, 0.05].forEach((ex) => {
          const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.17, 4, 8), fur);
          ear.position.set(ex, 0.5, 0.18);
          g.add(ear);
        });
      } else if (a.species === 'bird') {
        const feather = new THREE.MeshStandardMaterial({ color: '#0284C7', roughness: 0.48 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), feather);
        body.scale.set(0.82, 0.72, 1.65);
        g.add(body);
        const wingL = new THREE.Mesh(wingGeoL, feather);
        wingL.position.set(-0.07, 0.02, 0);
        const wingR = new THREE.Mesh(wingGeoR, feather);
        wingR.position.set(0.07, 0.02, 0);
        g.add(wingL, wingR);
        g.userData.wings = [wingL, wingR];
      } else if (a.species === 'wolf') {
        const wolfMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.82 });
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.56, 8, 12), wolfMat);
        body.rotation.x = Math.PI / 2;
        body.position.y = 0.52;
        g.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), wolfMat);
        head.position.set(0, 0.7, 0.42);
        g.add(head);
        const tail = new THREE.Mesh(wolfTailGeo, wolfMat);
        tail.position.set(0, 0.56, -0.38);
        tail.rotation.x = -1.05;
        g.add(tail);
        [-0.12, 0.12].forEach((lx) => {
          [-0.28, 0.28].forEach((lz) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.03, 0.45, 8), wolfMat);
            leg.position.set(lx, 0.23, lz);
            g.add(leg);
          });
        });
      } else {
        const bearMat = new THREE.MeshStandardMaterial({ color: '#451A03', roughness: 0.92 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.54, 14, 12), bearMat);
        body.scale.set(0.95, 0.88, 1.38);
        body.position.y = 0.78;
        g.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), bearMat);
        head.position.set(0, 1.05, 0.7);
        g.add(head);
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), darkEyeMat);
        nose.position.set(0, 1.0, 1.02);
        g.add(nose);
        [-0.28, 0.28].forEach((lx) => {
          [-0.4, 0.4].forEach((lz) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.095, 0.56, 10), bearMat);
            leg.position.set(lx, 0.28, lz);
            g.add(leg);
          });
        });
      }

      scene.add(g);
      return g;
    };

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
      (scene.background as THREE.Color).copy(skyHorizonColor);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(skyHorizonColor);
        scene.fog.density = env.weather === 'mist' ? 0.028 : env.weather === 'clear' ? 0.011 : 0.019;
      }
      sunLight.intensity = 0.55 + dayFactor * 1.5;
      hemiLight.intensity = 0.65 + dayFactor * 0.6;

      for (const cl of cloudClusters) {
        cl.group.position.x += cl.speed * delta;
        if (cl.group.position.x > 42) cl.group.position.x = -42;
      }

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

        // Pistol tracer beam flash (320ms visual pulse)
        if (liveEquip.lastShotAt && liveEquip.lastShotTarget && Date.now() - liveEquip.lastShotAt < 340) {
          const tgtY = groundHeightAt(liveEquip.lastShotTarget.x, liveEquip.lastShotTarget.z) + 0.55;
          const pArr = tracerGeo.attributes.position as THREE.BufferAttribute;
          pArr.setXYZ(0, rig.group.position.x, rig.group.position.y + 1.18, rig.group.position.z);
          pArr.setXYZ(1, liveEquip.lastShotTarget.x, tgtY, liveEquip.lastShotTarget.z);
          pArr.needsUpdate = true;
          tracerLine.visible = true;
        } else {
          tracerLine.visible = false;
        }
      }

      // 7. Synchronize Wildlife
      activeIds.clear();
      for (const animal of liveAnimals) {
        if (!animal.alive) continue;
        activeIds.add(animal.id);
        let g = animalGroups.get(animal.id);
        if (!g) {
          g = buildAnimalMesh(animal);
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
        if (animal.species === 'bird' && Array.isArray(g.userData.wings)) {
          const flap = Math.sin(elapsed * 9 + animal.x) * 0.52;
          g.userData.wings[0].rotation.z = flap;
          g.userData.wings[1].rotation.z = -flap;
        }
      }
      for (const [id, group] of animalGroups.entries()) {
        if (!activeIds.has(id)) {
          scene.remove(group);
          disposeObjectTree(group);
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
      disposeObjectTree(scene);
      cleanupEnv();
      renderer.dispose();
    };
  }, []);

  const weatherOptions: Array<{ id: ShivaWeather; label: string }> = [
    { id: 'clear', label: 'Ясно' },
    { id: 'mist', label: 'Туман' },
    { id: 'rain', label: 'Дождь' },
    { id: 'snow', label: 'Снег' },
  ];
  const seasonOptions: Array<{ id: ShivaSeason; label: string }> = [
    { id: 'spring', label: 'Весна' },
    { id: 'summer', label: 'Лето' },
    { id: 'autumn', label: 'Осень' },
    { id: 'winter', label: 'Зима' },
  ];

  const cameraButtons: Array<{ id: ShivaCameraFocus; label: string }> = [
    { id: 'archi', label: 'От 3-го лица' },
    { id: 'first_person', label: 'От 1-го лица' },
    { id: 'stump', label: 'Пенёк' },
    ...(structures.length > 0 ? [{ id: 'shelter' as const, label: 'База' }] : []),
    { id: 'free', label: 'Свободная' },
  ];

  const weaponLabelRu: Record<ShivaEquipmentState['weaponType'], string> = {
    none: 'Без оружия',
    club: 'Дубинка',
    axe: 'Топор',
    pickaxe: 'Кирка',
    spear: 'Копьё',
    crystal_blade: 'Клинок',
    pistol: `Пистолет (${equipment.ammoCount})`,
  };

  return (
    <div className="relative w-full h-[640px] lg:h-[720px] rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#F8FAFC] shadow-xs">
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal Top Bar */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3">
        <div className="pointer-events-auto px-4 py-2 rounded-xl bg-white/95 border border-[#E2E8F0] shadow-sm text-xs text-slate-600 flex items-center gap-2.5">
          <span className="font-semibold text-slate-900 whitespace-nowrap">
            День {environment.dayCount || 1}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono text-blue-700 font-semibold tabular-nums whitespace-nowrap">
            {String(Math.floor(environment.timeOfDay)).padStart(2, '0')}:
            {String(Math.floor((environment.timeOfDay % 1) * 60)).padStart(2, '0')}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="text-slate-700 truncate max-w-[210px]">{agents.archi.currentZone}</span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/95 border border-[#E2E8F0] shadow-sm">
          {cameraButtons.map((f) => (
            <button
              key={f.id}
              onClick={() => onChangeFocus(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                focusAgentId === f.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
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
            className="px-3.5 py-1 rounded-t-xl bg-white/95 border border-b-0 border-[#E2E8F0] text-[11px] font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer shadow-xs"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? 'Управление миром' : 'Свернуть панель'}</span>
          </button>
        </div>

        <div className="rounded-2xl bg-white/95 border border-[#E2E8F0] shadow-md p-3.5 space-y-2.5 text-xs text-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-[200px] flex-1">
              <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="text-[11px] text-slate-600 whitespace-nowrap font-medium">Время</span>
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
                aria-label="Время суток"
              />
              <button
                onClick={() => onUpdateEnvironment({ autoCycleTime: !environment.autoCycleTime })}
                className={`px-2.5 py-1 rounded-lg border text-[11px] whitespace-nowrap cursor-pointer transition-colors ${
                  environment.autoCycleTime
                    ? 'border-blue-200 text-blue-700 bg-blue-50 font-medium'
                    : 'border-slate-200 text-slate-500 bg-white hover:text-slate-900'
                }`}
              >
                {environment.autoCycleTime ? 'Авто' : 'Пауза'}
              </button>
            </div>

            <div className="flex items-center gap-1">
              {environment.weather === 'snow' ? (
                <Snowflake className="w-3.5 h-3.5 text-blue-600 mr-1" />
              ) : (
                <CloudRain className="w-3.5 h-3.5 text-blue-600 mr-1" />
              )}
              {weatherOptions.map((w) => (
                <button
                  key={w.id}
                  onClick={() => onUpdateEnvironment({ weather: w.id })}
                  className={`px-2.5 py-1 rounded-lg text-[11px] border whitespace-nowrap cursor-pointer transition-colors ${
                    environment.weather === w.id
                      ? 'border-blue-200 bg-blue-50 text-blue-700 font-semibold'
                      : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <Trees className="w-3.5 h-3.5 text-emerald-600 mr-1" />
              {seasonOptions.map((sOpt) => (
                <button
                  key={sOpt.id}
                  onClick={() => onUpdateEnvironment({ season: sOpt.id })}
                  className={`px-2.5 py-1 rounded-lg text-[11px] border whitespace-nowrap cursor-pointer transition-colors ${
                    environment.season === sOpt.id
                      ? 'border-slate-900 bg-slate-900 text-white font-medium'
                      : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sOpt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] text-[11px] text-slate-500">
            <span className="text-slate-700 font-medium truncate max-w-md">
              Арчи: {agents.archi.activityLabel}
            </span>
            <span className="font-mono tabular-nums text-slate-600">
              Построек: {structures.length} · Зверей: {animals.filter((a) => a.alive).length} · {weaponLabelRu[equipment.weaponType]}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
