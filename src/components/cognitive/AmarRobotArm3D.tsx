import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RotateCcw, Trash2, Compass } from 'lucide-react';
import type { SixDofKinematicsResult } from '../../utils/amarLabMath.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import {
  addStudioSoftboxes,
  createBrushedMetalNormalMap,
  createBrushedMetalTexture,
  createCarbonWeaveTexture,
  createDegreeDialTexture,
  createGlowSpriteTexture,
  createLabDeckTexture,
  createRadialShadowTexture,
  createShivaStudioRenderer,
  disposeObjectTree,
  scheduleNextLoopFrame,
} from '../shiva/three/shiva3dShared.ts';

interface AmarRobotArm3DProps {
  joints: number[];
  kinematics: SixDofKinematicsResult;
}

const DEFAULT_CAM_POS = new THREE.Vector3(1.55, 1.18, 1.72);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.48, 0);

function makeDhMatrix(thetaRad: number, d: number, a: number, alphaRad: number): THREE.Matrix4 {
  const ct = Math.cos(thetaRad);
  const st = Math.sin(thetaRad);
  const ca = Math.cos(alphaRad);
  const sa = Math.sin(alphaRad);
  const m = new THREE.Matrix4();
  m.set(
    ct, -st * ca, st * sa, a * ct,
    st, ct * ca, -ct * sa, a * st,
    0, sa, ca, d,
    0, 0, 0, 1
  );
  return m;
}

function alignCylinderBetween(
  mesh: THREE.Object3D,
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  up = new THREE.Vector3(0, 1, 0)
): number {
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const len = dir.length();
  mesh.position.addVectors(p0, p1).multiplyScalar(0.5);
  if (len > 1e-5) {
    mesh.quaternion.setFromUnitVectors(up, dir.normalize());
  }
  return len;
}

export const AmarRobotArm3D: React.FC<AmarRobotArm3DProps> = ({ joints, kinematics }) => {
  const { tr } = useLanguage();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const jointsRef = useRef<number[]>(joints);
  const kinematicsRef = useRef<SixDofKinematicsResult>(kinematics);
  const [webglFailed, setWebglFailed] = useState(false);
  const [showWorkspace, setShowWorkspace] = useState(true);
  const showWorkspaceRef = useRef(true);
  const resetCamFnRef = useRef<(() => void) | null>(null);
  const clearTrailFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    jointsRef.current = joints;
  }, [joints]);

  useEffect(() => {
    kinematicsRef.current = kinematics;
  }, [kinematics]);

  useEffect(() => {
    showWorkspaceRef.current = showWorkspace;
  }, [showWorkspace]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createShivaStudioRenderer(container);
    if (!studio) {
      setWebglFailed(true);
      return;
    }

    const { renderer, isSoftwareGl, envMap, cleanupEnv } = studio;
    renderer.toneMappingExposure = 1.1;

    const scene = new THREE.Scene();
    const isDark = () => document.documentElement.classList.contains('dark');
    let lastDark = isDark();
    scene.background = new THREE.Color(lastDark ? '#080C16' : '#EEF2F8');
    scene.fog = new THREE.FogExp2(lastDark ? '#080C16' : '#EEF2F8', 0.085);
    if (envMap) {
      scene.environment = envMap;
      scene.environmentIntensity = lastDark ? 0.92 : 0.78;
    }

    const width = Math.max(container.clientWidth || 600, 280);
    const height = Math.max(container.clientHeight || 360, 220);
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 30);
    camera.position.copy(DEFAULT_CAM_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.minDistance = 0.72;
    controls.maxDistance = 4.2;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.copy(DEFAULT_TARGET);
    controls.update();

    resetCamFnRef.current = () => {
      camera.position.copy(DEFAULT_CAM_POS);
      controls.target.copy(DEFAULT_TARGET);
      controls.update();
    };

    // Studio Lighting
    const hemi = new THREE.HemisphereLight('#E0F2FE', lastDark ? '#0F172A' : '#CBD5E1', lastDark ? 0.65 : 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFFBEB', lastDark ? 2.4 : 2.1);
    keyLight.position.set(2.8, 4.2, 2.5);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 12;
      keyLight.shadow.camera.left = -1.6;
      keyLight.shadow.camera.right = 1.6;
      keyLight.shadow.camera.top = 1.8;
      keyLight.shadow.camera.bottom = -1.2;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38BDF8', lastDark ? 1.5 : 0.95);
    rimLight.position.set(-2.6, 2.2, -2.2);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight('#E2E8F0', lastDark ? 0.55 : 0.7);
    fillLight.position.set(-2.0, 1.4, 2.4);
    scene.add(fillLight);

    addStudioSoftboxes(scene, isSoftwareGl, lastDark ? 'dark' : 'light');

    // Procedural PBR Textures
    const deckTexLight = createLabDeckTexture(renderer, '#1D4ED8', 'light');
    const deckTexDark = createLabDeckTexture(renderer, '#38BDF8', 'dark');
    const brushedTex = createBrushedMetalTexture(renderer);
    const brushedNorm = createBrushedMetalNormalMap(renderer);
    const carbonTex = createCarbonWeaveTexture(renderer);
    const dialTex = createDegreeDialTexture(renderer, '#D97706', '#1E293B');
    const shadowTex = createRadialShadowTexture();
    const glowTex = createGlowSpriteTexture();

    // Shared PBR Materials
    const castIronMat = new THREE.MeshStandardMaterial({
      color: '#1E293B',
      metalness: 0.72,
      roughness: 0.48,
      normalMap: brushedNorm,
      normalScale: new THREE.Vector2(0.18, 0.18),
    });

    const titaniumMat = new THREE.MeshStandardMaterial({
      color: '#E2E8F0',
      map: brushedTex,
      normalMap: brushedNorm,
      normalScale: new THREE.Vector2(0.22, 0.22),
      metalness: 0.84,
      roughness: 0.28,
    });

    const cobaltMat = new THREE.MeshPhysicalMaterial({
      color: '#1D4ED8',
      metalness: 0.48,
      roughness: 0.24,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    });

    const carbonMat = new THREE.MeshStandardMaterial({
      color: '#1F2937',
      map: carbonTex,
      metalness: 0.32,
      roughness: 0.42,
    });

    const copperMat = new THREE.MeshStandardMaterial({
      color: '#D97706',
      metalness: 0.88,
      roughness: 0.22,
    });

    const dialMat = new THREE.MeshStandardMaterial({
      map: dialTex,
      metalness: 0.75,
      roughness: 0.26,
    });

    const accentEmissiveMat = new THREE.MeshStandardMaterial({
      color: '#0EA5E9',
      emissive: '#0EA5E9',
      emissiveIntensity: 1.35,
      roughness: 0.2,
      metalness: 0.1,
    });

    const warningHaloMat = new THREE.MeshBasicMaterial({
      color: '#F59E0B',
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const deckMat = new THREE.MeshStandardMaterial({
      map: lastDark ? deckTexDark : deckTexLight,
      roughness: lastDark ? 0.46 : 0.62,
      metalness: lastDark ? 0.38 : 0.12,
    });

    // Calibrated Turntable Deck & Floor
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1.42, 64), deckMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const floorRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.42, 0.018, 12, 72),
      castIronMat
    );
    floorRim.rotation.x = Math.PI / 2;
    floorRim.position.y = 0.004;
    scene.add(floorRim);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.002;
    scene.add(shadowPlane);

    // Subtle 3D Workspace Envelope Wireframe Sphere
    const workspaceGroup = new THREE.Group();
    const reachOuter = 0.4 + 0.35 + 0.15 + 0.18;
    const reachRing = new THREE.Mesh(
      new THREE.TorusGeometry(reachOuter, 0.004, 8, 96),
      new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      })
    );
    reachRing.rotation.x = Math.PI / 2;
    reachRing.position.y = 0.25;
    workspaceGroup.add(reachRing);

    const reachArcGeo = new THREE.TorusGeometry(reachOuter, 0.0035, 8, 72, Math.PI);
    const reachArcMat = new THREE.MeshBasicMaterial({
      color: '#3B82F6',
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });
    const arc1 = new THREE.Mesh(reachArcGeo, reachArcMat);
    arc1.position.y = 0.25;
    workspaceGroup.add(arc1);
    const arc2 = new THREE.Mesh(reachArcGeo, reachArcMat);
    arc2.rotation.y = Math.PI / 2;
    arc2.position.y = 0.25;
    workspaceGroup.add(arc2);
    scene.add(workspaceGroup);

    // Static Industrial Pedestal Plinth (Z = 0..0.09 in Y-up)
    const plinth = new THREE.Group();
    const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.275, 0.055, 48), castIronMat);
    baseDisc.position.y = 0.0275;
    baseDisc.castShadow = true;
    baseDisc.receiveShadow = true;
    plinth.add(baseDisc);

    const cautionRing = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.248, 0.012, 48), copperMat);
    cautionRing.position.y = 0.058;
    plinth.add(cautionRing);

    const boltGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.014, 6);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bolt = new THREE.Mesh(boltGeo, titaniumMat);
      bolt.position.set(Math.cos(a) * 0.215, 0.062, Math.sin(a) * 0.215);
      plinth.add(bolt);
    }

    const dialCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.185, 0.185, 0.036, 48, 1, true),
      dialMat
    );
    dialCollar.position.y = 0.082;
    plinth.add(dialCollar);

    const baseInner = new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.195, 0.044, 36), castIronMat);
    baseInner.position.y = 0.084;
    baseInner.castShadow = true;
    plinth.add(baseInner);
    scene.add(plinth);

    // DH Coordinate Root (maps Standard DH Z-up into Three.js Y-up via RotX(-PI/2))
    const dhRoot = new THREE.Group();
    dhRoot.rotation.x = -Math.PI / 2;
    scene.add(dhRoot);

    // Helper: joint actuator drum aligned along local Z
    const makeJointDrum = (radius: number, width: number, bodyMat: THREE.Material) => {
      const g = new THREE.Group();
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 32), bodyMat);
      drum.rotation.x = Math.PI / 2;
      drum.castShadow = true;
      drum.receiveShadow = true;
      g.add(drum);

      const capGeo = new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, width + 0.012, 24);
      const cap = new THREE.Mesh(capGeo, copperMat);
      cap.rotation.x = Math.PI / 2;
      g.add(cap);

      const ledRing = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.84, 0.0045, 8, 32),
        accentEmissiveMat
      );
      ledRing.position.z = width * 0.5 + 0.002;
      g.add(ledRing);
      const ledRingBack = ledRing.clone();
      ledRingBack.position.z = -width * 0.5 - 0.002;
      g.add(ledRingBack);
      return g;
    };

    // Frame 0->1: Rotating Shoulder Turret
    const turret = new THREE.Group();
    const turretDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.155, 0.145, 36), cobaltMat);
    turretDrum.rotation.x = Math.PI / 2;
    turretDrum.position.z = 0.165;
    turretDrum.castShadow = true;
    turret.add(turretDrum);

    const turretNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.132, 0.045, 32), titaniumMat);
    turretNeck.rotation.x = Math.PI / 2;
    turretNeck.position.z = 0.11;
    turret.add(turretNeck);

    // Shoulder cheeks
    const shoulderDrum = makeJointDrum(0.088, 0.19, castIronMat);
    shoulderDrum.position.set(0, 0, 0.25);
    turret.add(shoulderDrum);
    dhRoot.add(turret);

    // Link 2: Upper Arm (length a2 = 0.40m along segment P1->P2)
    const upperArm = new THREE.Group();
    const uaBody = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.4, 0.11), cobaltMat);
    uaBody.castShadow = true;
    uaBody.receiveShadow = true;
    upperArm.add(uaBody);

    const uaCarbonTop = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.31, 0.118), carbonMat);
    upperArm.add(uaCarbonTop);

    // Cooling ribs along upper arm
    for (let i = -2; i <= 2; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.012, 0.122), titaniumMat);
      fin.position.y = i * 0.055;
      upperArm.add(fin);
    }

    // Twin hydraulic side rods
    for (const sx of [-0.056, 0.056]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.35, 16), titaniumMat);
      rod.position.set(sx, 0, 0.028);
      upperArm.add(rod);
    }
    dhRoot.add(upperArm);

    // Elbow Actuator Housing (at P2)
    const elbowDrum = makeJointDrum(0.072, 0.16, castIronMat);
    dhRoot.add(elbowDrum);

    // Link 3: Forearm (length a3 = 0.35m along segment P2->P3)
    const forearm = new THREE.Group();
    const faTube = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, 0.35, 28), titaniumMat);
    faTube.castShadow = true;
    faTube.receiveShadow = true;
    forearm.add(faTube);

    const faSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.18, 28), carbonMat);
    faSleeve.position.y = -0.02;
    forearm.add(faSleeve);

    const faCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.022, 28), cobaltMat);
    faCollar.position.y = 0.12;
    forearm.add(faCollar);

    const faCollar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.022, 28), copperMat);
    faCollar2.position.y = -0.11;
    forearm.add(faCollar2);
    dhRoot.add(forearm);

    // Link 4: Wrist Neck (P3->P4)
    const wristNeck = new THREE.Group();
    const wnBody = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.15, 24), castIronMat);
    wnBody.castShadow = true;
    wristNeck.add(wnBody);
    dhRoot.add(wristNeck);

    // Spherical Wrist Center Housing (P4)
    const wristSphere = new THREE.Group();
    const wsCore = new THREE.Mesh(new THREE.SphereGeometry(0.058, 28, 20), cobaltMat);
    wsCore.castShadow = true;
    wristSphere.add(wsCore);
    const wsRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.008, 10, 28), copperMat);
    wristSphere.add(wsRing);

    // Singularity warning halo around wrist
    const warningHalo = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.008, 10, 40), warningHaloMat);
    wristSphere.add(warningHalo);
    dhRoot.add(wristSphere);

    // End-Effector Flange & Dual-Jaw Parallel Gripper (driven directly by exact T6 matrix)
    const toolGroup = new THREE.Group();
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.032, 28), titaniumMat);
    flange.rotation.x = Math.PI / 2;
    flange.position.z = -0.02;
    toolGroup.add(flange);

    const flangeRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.004, 8, 28), accentEmissiveMat);
    flangeRing.position.z = -0.006;
    toolGroup.add(flangeRing);

    const jawBase = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.036, 0.024), castIronMat);
    jawBase.position.set(0, 0, -0.042);
    toolGroup.add(jawBase);

    const jawGeo = new THREE.BoxGeometry(0.015, 0.024, 0.072);
    const jawLeft = new THREE.Mesh(jawGeo, titaniumMat);
    jawLeft.position.set(-0.034, 0, -0.082);
    toolGroup.add(jawLeft);

    const jawRight = new THREE.Mesh(jawGeo, titaniumMat);
    jawRight.position.set(0.034, 0, -0.082);
    toolGroup.add(jawRight);

    const padGeo = new THREE.BoxGeometry(0.008, 0.02, 0.036);
    const padL = new THREE.Mesh(padGeo, copperMat);
    padL.position.set(-0.024, 0, -0.096);
    toolGroup.add(padL);
    const padR = new THREE.Mesh(padGeo, copperMat);
    padR.position.set(0.024, 0, -0.096);
    toolGroup.add(padR);

    // TCP Laser Beacon at exact (0,0,0) of Frame 6
    const tcpBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 18, 14),
      new THREE.MeshBasicMaterial({ color: '#EF4444' })
    );
    toolGroup.add(tcpBeacon);

    const tcpGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: '#F87171',
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    tcpGlow.scale.set(0.14, 0.14, 1);
    toolGroup.add(tcpGlow);

    // Exact DH tool mounting bracket connecting P4->TCP
    const toolShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.034, 0.18, 20), carbonMat);
    toolShaft.castShadow = true;
    dhRoot.add(toolShaft);
    dhRoot.add(toolGroup);

    // Braided Umbilical Cable (updated dynamically from shoulder to elbow to wrist)
    let cableMesh: THREE.Mesh | null = null;
    const cableMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.72,
      metalness: 0.18,
    });
    let cableSignature = '';

    // Tool-tip 3D motion trail buffer
    const MAX_TRAIL = 140;
    const trailPositions = new Float32Array(MAX_TRAIL * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    trailGeo.setDrawRange(0, 0);
    const trailMat = new THREE.LineBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.75,
    });
    const trailLine = new THREE.Line(trailGeo, trailMat);
    dhRoot.add(trailLine);
    let trailCount = 0;
    const lastTrailPt = new THREE.Vector3(999, 999, 999);

    clearTrailFnRef.current = () => {
      trailCount = 0;
      trailGeo.setDrawRange(0, 0);
      lastTrailPt.set(999, 999, 999);
    };

    // Axis Triad Indicator at origin
    const axesHelper = new THREE.AxesHelper(0.32);
    axesHelper.position.set(0, 0, 0.005);
    dhRoot.add(axesHelper);

    const framePts = Array.from({ length: 7 }, () => new THREE.Vector3());
    const t6Mat = new THREE.Matrix4();
    const tmpPos = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpScale = new THREE.Vector3();

    const updateRobotPose = (qDeg: number[], timeSec: number) => {
      const q = qDeg.map((d) => ((Number.isFinite(d) ? d : 0) * Math.PI) / 180);
      const dhList: Array<[number, number, number, number]> = [
        [q[0] || 0, 0.25, 0.0, Math.PI / 2],
        [(q[1] || 0) + Math.PI / 2, 0.0, 0.4, 0.0],
        [q[2] || 0, 0.0, 0.35, -Math.PI / 2],
        [q[3] || 0, 0.15, 0.0, Math.PI / 2],
        [q[4] || 0, 0.0, 0.0, -Math.PI / 2],
        [q[5] || 0, 0.18, 0.04, 0.0],
      ];

      framePts[0].set(0, 0, 0);
      const T = new THREE.Matrix4().identity();
      const tFrames: THREE.Matrix4[] = [];
      for (let i = 0; i < dhList.length; i++) {
        const [th, d, a, al] = dhList[i];
        T.multiply(makeDhMatrix(th, d, a, al));
        tFrames.push(T.clone());
        framePts[i + 1].setFromMatrixPosition(T);
      }

      // Base turret yaw (theta1)
      turret.rotation.z = q[0] || 0;

      // Upper arm P1 -> P2
      const uaLen = alignCylinderBetween(upperArm, framePts[1], framePts[2]);
      upperArm.scale.set(1, Math.max(0.1, uaLen / 0.4), 1);

      // Elbow actuator oriented along frame 1 Z axis
      elbowDrum.position.copy(framePts[2]);
      tFrames[1].decompose(tmpPos, tmpQuat, tmpScale);
      elbowDrum.quaternion.copy(tmpQuat);

      // Forearm P2 -> P3
      const faLen = alignCylinderBetween(forearm, framePts[2], framePts[3]);
      forearm.scale.set(1, Math.max(0.1, faLen / 0.35), 1);

      // Wrist neck P3 -> P4
      const wnLen = alignCylinderBetween(wristNeck, framePts[3], framePts[4]);
      wristNeck.scale.set(1, Math.max(0.1, wnLen / 0.15), 1);

      // Spherical wrist housing at P4
      wristSphere.position.copy(framePts[4]);
      tFrames[4].decompose(tmpPos, tmpQuat, tmpScale);
      wristSphere.quaternion.copy(tmpQuat);

      // Tool shaft P4 -> P6
      const tsLen = alignCylinderBetween(toolShaft, framePts[4], framePts[6]);
      toolShaft.scale.set(1, Math.max(0.1, tsLen / 0.18), 1);

      // Tool gripper at exact Frame 6
      t6Mat.copy(tFrames[5]);
      t6Mat.decompose(tmpPos, tmpQuat, tmpScale);
      toolGroup.position.copy(tmpPos);
      toolGroup.quaternion.copy(tmpQuat);

      // Update umbilical cable smoothly when joint angles shift noticeably
      const sig = qDeg.slice(0, 5).map((v) => Math.round(v)).join(',');
      if (sig !== cableSignature && !isSoftwareGl) {
        cableSignature = sig;
        const cStart = framePts[1].clone().add(new THREE.Vector3(0, 0, -0.02));
        const mid1 = framePts[1]
          .clone()
          .lerp(framePts[2], 0.5)
          .add(new THREE.Vector3(0, 0, 0.085));
        const mid2 = framePts[2]
          .clone()
          .lerp(framePts[3], 0.45)
          .add(new THREE.Vector3(0, 0, 0.075));
        const cEnd = framePts[4].clone();
        const curve = new THREE.CatmullRomCurve3([cStart, mid1, mid2, cEnd]);
        const newGeo = new THREE.TubeGeometry(curve, 24, 0.011, 8, false);
        if (cableMesh) {
          cableMesh.geometry.dispose();
          cableMesh.geometry = newGeo;
        } else {
          cableMesh = new THREE.Mesh(newGeo, cableMat);
          cableMesh.castShadow = true;
          dhRoot.add(cableMesh);
        }
      }

      // Update singularity warning visuals
      const isSing = kinematicsRef.current.isSingularity;
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 6.5);
      warningHaloMat.opacity = isSing ? 0.55 + pulse * 0.4 : 0;
      warningHalo.scale.setScalar(isSing ? 1.0 + pulse * 0.16 : 1);
      accentEmissiveMat.color.set(isSing ? '#F59E0B' : '#0EA5E9');
      accentEmissiveMat.emissive.set(isSing ? '#F59E0B' : '#0EA5E9');
      accentEmissiveMat.emissiveIntensity = isSing ? 1.5 + pulse * 0.8 : 1.25;
      tcpGlow.scale.setScalar(0.13 + pulse * 0.025);

      // Update 3D tool-tip trail
      const tip = framePts[6];
      if (tip.distanceTo(lastTrailPt) > 0.012) {
        if (trailCount < MAX_TRAIL) {
          trailPositions[trailCount * 3] = tip.x;
          trailPositions[trailCount * 3 + 1] = tip.y;
          trailPositions[trailCount * 3 + 2] = tip.z;
          trailCount++;
        } else {
          trailPositions.copyWithin(0, 3);
          const idx = (MAX_TRAIL - 1) * 3;
          trailPositions[idx] = tip.x;
          trailPositions[idx + 1] = tip.y;
          trailPositions[idx + 2] = tip.z;
        }
        trailGeo.setDrawRange(0, trailCount);
        (trailGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        lastTrailPt.copy(tip);
      }
    };

    // Theme observer so light/dark toggle switches scene backdrop & deck cleanly
    const syncTheme = () => {
      const darkNow = isDark();
      if (darkNow !== lastDark) {
        lastDark = darkNow;
        const bg = new THREE.Color(darkNow ? '#080C16' : '#EEF2F8');
        scene.background = bg;
        if (scene.fog instanceof THREE.FogExp2) scene.fog.color.copy(bg);
        deckMat.map = darkNow ? deckTexDark : deckTexLight;
        deckMat.roughness = darkNow ? 0.46 : 0.62;
        deckMat.metalness = darkNow ? 0.38 : 0.12;
        deckMat.needsUpdate = true;
        hemi.intensity = darkNow ? 0.65 : 1.05;
        keyLight.intensity = darkNow ? 2.4 : 2.1;
        rimLight.intensity = darkNow ? 1.5 : 0.95;
        scene.environmentIntensity = darkNow ? 0.92 : 0.78;
      }
    };

    let resizeRafId = 0;
    let lastWidth = 0;
    let lastHeight = 0;
    const resizeObserver = new ResizeObserver(() => {
      if (resizeRafId) return;
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        if (disposed) return;
        const w = Math.max(container.clientWidth || 600, 240);
        const h = Math.max(container.clientHeight || 360, 200);
        if (w === lastWidth && h === lastHeight) return;
        lastWidth = w;
        lastHeight = h;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
    });
    resizeObserver.observe(container);

    let disposed = false;
    let timerId = 0;
    let isTimeout = false;
    const startTime = performance.now();

    const animate = () => {
      if (disposed) return;
      const t = (performance.now() - startTime) * 0.001;
      syncTheme();
      workspaceGroup.visible = showWorkspaceRef.current;
      updateRobotPose(jointsRef.current, t);
      controls.update();
      renderer.render(scene, camera);

      scheduleNextLoopFrame(renderer, isSoftwareGl, animate, (id, timeout) => {
        timerId = id;
        isTimeout = timeout;
      });
    };

    updateRobotPose(jointsRef.current, 0);
    renderer.render(scene, camera);
    scheduleNextLoopFrame(renderer, isSoftwareGl, animate, (id, timeout) => {
      timerId = id;
      isTimeout = timeout;
    });

    return () => {
      disposed = true;
      if (isTimeout) window.clearTimeout(timerId);
      else cancelAnimationFrame(timerId);
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeObserver.disconnect();
      controls.dispose();
      cleanupEnv();
      disposeObjectTree(scene);
      deckTexLight.dispose();
      deckTexDark.dispose();
      brushedTex.dispose();
      brushedNorm.dispose();
      carbonTex.dispose();
      dialTex.dispose();
      shadowTex.dispose();
      glowTex.dispose();
      renderer.dispose();
      resetCamFnRef.current = null;
      clearTrailFnRef.current = null;
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="h-[340px] w-full rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] flex items-center justify-center p-6 text-center text-xs font-mono text-[#64748B]">
        {tr(
          'WebGL недоступен — используйте ортогональные проекции ниже.',
          'WebGL боломжгүй байна — доорх ортогонал проекцуудыг ашиглана уу.',
          'WebGL unavailable — please use the orthographic projections below.'
        )}
      </div>
    );
  }

  return (
    <div className="relative h-[340px] sm:h-[380px] w-full rounded-xl overflow-hidden border border-[#CBD5E1] dark:border-[#262A33] bg-[#EEF2F8] dark:bg-[#080C16]">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal Top-Left Title Chip */}
      <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/90 dark:bg-[#0F172A]/90 border border-[#CBD5E1] dark:border-[#262A33] text-[10px] font-mono text-[#0F172A] dark:text-[#E2E8F0]">
        6-DoF PUMA · PBR 3D
      </div>

      {/* Bottom Compact Control Dock (solid/translucent, no backdrop-blur over WebGL) */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setShowWorkspace((v) => !v)}
          className={`px-2 py-1 rounded-md border text-[10px] font-mono flex items-center gap-1 cursor-pointer transition-colors ${
            showWorkspace
              ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
              : 'bg-white/90 dark:bg-[#0F172A]/90 text-[#334155] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#262A33]'
          }`}
          title={tr('Рабочая зона', 'Ажлын бүс', 'Workspace reach')}
        >
          <Compass className="w-3 h-3" />
          <span>{tr('Зона', 'Бүс', 'Reach')}</span>
        </button>
        <button
          type="button"
          onClick={() => clearTrailFnRef.current?.()}
          className="px-2 py-1 rounded-md bg-white/90 dark:bg-[#0F172A]/90 border border-[#CBD5E1] dark:border-[#262A33] text-[10px] font-mono text-[#334155] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white flex items-center gap-1 cursor-pointer"
          title={tr('Очистить траекторию', 'Зам цэвэрлэх', 'Clear TCP trail')}
        >
          <Trash2 className="w-3 h-3" />
          <span>{tr('След', 'Мөр', 'Trail')}</span>
        </button>
        <button
          type="button"
          onClick={() => resetCamFnRef.current?.()}
          className="px-2 py-1 rounded-md bg-white/90 dark:bg-[#0F172A]/90 border border-[#CBD5E1] dark:border-[#262A33] text-[10px] font-mono text-[#334155] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white flex items-center gap-1 cursor-pointer"
          title={tr('Сбросить камеру', 'Камер шинэчлэх', 'Reset camera')}
        >
          <RotateCcw className="w-3 h-3" />
          <span>{tr('Вид', 'Харах', 'Reset')}</span>
        </button>
      </div>
    </div>
  );
};
