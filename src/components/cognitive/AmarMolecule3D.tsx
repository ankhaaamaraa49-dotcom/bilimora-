import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RotateCcw } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import {
  addStudioSoftboxes,
  createBrushedMetalNormalMap,
  createBrushedMetalTexture,
  createGlowSpriteTexture,
  createLabDeckTexture,
  createRadialShadowTexture,
  createShivaStudioRenderer,
  disposeObjectTree,
  scheduleNextLoopFrame,
} from '../shiva/three/shiva3dShared.ts';

export type AmarReactionId = 'water_synthesis' | 'ammonia_haber' | 'methane_combustion';

interface Atom3D {
  id: string;
  el: 'H' | 'O' | 'N' | 'C';
  pos: [number, number, number];
}

interface Bond3D {
  from: string;
  to: string;
  order: 1 | 2 | 3;
}

interface MoleculeSet {
  atoms: Atom3D[];
  bonds: Bond3D[];
}

const CPK_STYLE: Record<Atom3D['el'], { color: string; r: number; emissive: string }> = {
  H: { color: '#93C5FD', r: 0.21, emissive: '#1D4ED8' },
  O: { color: '#EF4444', r: 0.31, emissive: '#991B1B' },
  N: { color: '#2563EB', r: 0.32, emissive: '#1E3A8A' },
  C: { color: '#334155', r: 0.35, emissive: '#0F172A' },
};

const REACTION_3D: Record<AmarReactionId, { reactants: MoleculeSet; products: MoleculeSet }> = {
  water_synthesis: {
    reactants: {
      atoms: [
        { id: 'h1', el: 'H', pos: [-1.45, 0.42, 0.25] },
        { id: 'h2', el: 'H', pos: [-0.85, 0.42, 0.25] },
        { id: 'h3', el: 'H', pos: [-1.25, -0.45, -0.25] },
        { id: 'h4', el: 'H', pos: [-0.65, -0.45, -0.25] },
        { id: 'o1', el: 'O', pos: [0.62, 0.05, 0.05] },
        { id: 'o2', el: 'O', pos: [1.46, 0.05, -0.05] },
      ],
      bonds: [
        { from: 'h1', to: 'h2', order: 1 },
        { from: 'h3', to: 'h4', order: 1 },
        { from: 'o1', to: 'o2', order: 2 },
      ],
    },
    products: {
      atoms: [
        // Bent H2O #1 (~104.5°)
        { id: 'o1', el: 'O', pos: [-0.95, 0.24, 0.15] },
        { id: 'h1', el: 'H', pos: [-1.46, -0.2, 0.25] },
        { id: 'h2', el: 'H', pos: [-0.44, -0.2, 0.05] },
        // Bent H2O #2 (~104.5°)
        { id: 'o2', el: 'O', pos: [0.95, -0.1, -0.12] },
        { id: 'h3', el: 'H', pos: [0.44, 0.34, -0.24] },
        { id: 'h4', el: 'H', pos: [1.46, 0.34, 0.0] },
      ],
      bonds: [
        { from: 'o1', to: 'h1', order: 1 },
        { from: 'o1', to: 'h2', order: 1 },
        { from: 'o2', to: 'h3', order: 1 },
        { from: 'o2', to: 'h4', order: 1 },
      ],
    },
  },
  ammonia_haber: {
    reactants: {
      atoms: [
        { id: 'n1', el: 'N', pos: [-1.38, 0.05, 0] },
        { id: 'n2', el: 'N', pos: [-0.52, 0.05, 0] },
        { id: 'h1', el: 'H', pos: [0.68, 0.62, 0.25] },
        { id: 'h2', el: 'H', pos: [1.26, 0.62, 0.25] },
        { id: 'h3', el: 'H', pos: [0.82, 0.0, -0.45] },
        { id: 'h4', el: 'H', pos: [1.4, 0.0, -0.45] },
        { id: 'h5', el: 'H', pos: [0.68, -0.62, 0.25] },
        { id: 'h6', el: 'H', pos: [1.26, -0.62, 0.25] },
      ],
      bonds: [
        { from: 'n1', to: 'n2', order: 3 },
        { from: 'h1', to: 'h2', order: 1 },
        { from: 'h3', to: 'h4', order: 1 },
        { from: 'h5', to: 'h6', order: 1 },
      ],
    },
    products: {
      atoms: [
        // Trigonal pyramidal NH3 #1
        { id: 'n1', el: 'N', pos: [-0.95, 0.35, 0.0] },
        { id: 'h1', el: 'H', pos: [-0.95, -0.1, 0.56] },
        { id: 'h2', el: 'H', pos: [-1.43, -0.1, -0.28] },
        { id: 'h3', el: 'H', pos: [-0.47, -0.1, -0.28] },
        // Trigonal pyramidal NH3 #2 (inverted)
        { id: 'n2', el: 'N', pos: [0.95, -0.28, 0.0] },
        { id: 'h4', el: 'H', pos: [0.95, 0.17, -0.56] },
        { id: 'h5', el: 'H', pos: [1.43, 0.17, 0.28] },
        { id: 'h6', el: 'H', pos: [0.47, 0.17, 0.28] },
      ],
      bonds: [
        { from: 'n1', to: 'h1', order: 1 },
        { from: 'n1', to: 'h2', order: 1 },
        { from: 'n1', to: 'h3', order: 1 },
        { from: 'n2', to: 'h4', order: 1 },
        { from: 'n2', to: 'h5', order: 1 },
        { from: 'n2', to: 'h6', order: 1 },
      ],
    },
  },
  methane_combustion: {
    reactants: {
      atoms: [
        // True tetrahedral CH4 (109.5°)
        { id: 'c1', el: 'C', pos: [-0.95, 0.02, 0.0] },
        { id: 'h1', el: 'H', pos: [-0.95 + 0.44, 0.02 + 0.44, 0.44] },
        { id: 'h2', el: 'H', pos: [-0.95 + 0.44, 0.02 - 0.44, -0.44] },
        { id: 'h3', el: 'H', pos: [-0.95 - 0.44, 0.02 + 0.44, -0.44] },
        { id: 'h4', el: 'H', pos: [-0.95 - 0.44, 0.02 - 0.44, 0.44] },
        // 2 O2
        { id: 'o1', el: 'O', pos: [0.78, 0.46, 0.22] },
        { id: 'o2', el: 'O', pos: [1.56, 0.46, 0.22] },
        { id: 'o3', el: 'O', pos: [0.78, -0.46, -0.22] },
        { id: 'o4', el: 'O', pos: [1.56, -0.46, -0.22] },
      ],
      bonds: [
        { from: 'c1', to: 'h1', order: 1 },
        { from: 'c1', to: 'h2', order: 1 },
        { from: 'c1', to: 'h3', order: 1 },
        { from: 'c1', to: 'h4', order: 1 },
        { from: 'o1', to: 'o2', order: 2 },
        { from: 'o3', to: 'o4', order: 2 },
      ],
    },
    products: {
      atoms: [
        // Linear CO2
        { id: 'c1', el: 'C', pos: [0.0, 0.42, 0.0] },
        { id: 'o1', el: 'O', pos: [-0.88, 0.42, 0.0] },
        { id: 'o2', el: 'O', pos: [0.88, 0.42, 0.0] },
        // H2O #1
        { id: 'o3', el: 'O', pos: [-0.92, -0.35, 0.35] },
        { id: 'h1', el: 'H', pos: [-1.42, -0.78, 0.35] },
        { id: 'h2', el: 'H', pos: [-0.42, -0.78, 0.35] },
        // H2O #2
        { id: 'o4', el: 'O', pos: [0.92, -0.35, -0.35] },
        { id: 'h3', el: 'H', pos: [0.42, -0.78, -0.35] },
        { id: 'h4', el: 'H', pos: [1.42, -0.78, -0.35] },
      ],
      bonds: [
        { from: 'c1', to: 'o1', order: 2 },
        { from: 'c1', to: 'o2', order: 2 },
        { from: 'o3', to: 'h1', order: 1 },
        { from: 'o3', to: 'h2', order: 1 },
        { from: 'o4', to: 'h3', order: 1 },
        { from: 'o4', to: 'h4', order: 1 },
      ],
    },
  },
};

interface AmarMolecule3DProps {
  reactionId: AmarReactionId;
  temperatureK: number;
  isSpontaneous: boolean;
}

const DEFAULT_CAM_POS = new THREE.Vector3(0.0, 1.35, 4.45);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.1, 0);

function buildMoleculeGroup(
  set: MoleculeSet,
  atomGeo: THREE.SphereGeometry,
  bondGeo: THREE.CylinderGeometry,
  bondMat: THREE.Material,
  haloGeo: THREE.SphereGeometry,
  glowTex: THREE.CanvasTexture
): THREE.Group {
  const group = new THREE.Group();
  const atomMap = new Map<string, Atom3D>();
  const up = new THREE.Vector3(0, 1, 0);

  for (const atom of set.atoms) {
    atomMap.set(atom.id, atom);
    const style = CPK_STYLE[atom.el];
    const mat = new THREE.MeshPhysicalMaterial({
      color: style.color,
      emissive: style.emissive,
      emissiveIntensity: 0.18,
      metalness: atom.el === 'C' ? 0.35 : 0.12,
      roughness: atom.el === 'C' ? 0.28 : 0.16,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    });
    const sphere = new THREE.Mesh(atomGeo, mat);
    sphere.scale.setScalar(style.r);
    sphere.position.set(atom.pos[0], atom.pos[1], atom.pos[2]);
    sphere.castShadow = true;
    sphere.userData.basePos = new THREE.Vector3(atom.pos[0], atom.pos[1], atom.pos[2]);
    sphere.userData.phase = atom.pos[0] * 3.1 + atom.pos[1] * 2.3 + atom.pos[2] * 1.9;
    sphere.userData.isAtom = true;
    group.add(sphere);

    // Subtle translucent electron-cloud halo
    const halo = new THREE.Mesh(
      haloGeo,
      new THREE.MeshBasicMaterial({
        color: style.color,
        transparent: true,
        opacity: 0.11,
        depthWrite: false,
      })
    );
    halo.scale.setScalar(style.r * 1.48);
    sphere.add(halo);

    // Soft specular glint sprite
    const glint = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glint.position.set(-0.32, 0.36, 0.72);
    glint.scale.setScalar(0.85);
    sphere.add(glint);
  }

  // Single / double / triple covalent bond cylinders
  for (const bond of set.bonds) {
    const a = atomMap.get(bond.from);
    const b = atomMap.get(bond.to);
    if (!a || !b) continue;
    const pA = new THREE.Vector3(...a.pos);
    const pB = new THREE.Vector3(...b.pos);
    const dir = new THREE.Vector3().subVectors(pB, pA);
    const len = dir.length();
    const dirN = dir.clone().normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(up, dirN);

    // Pick perpendicular offset vector
    const ref = Math.abs(dirN.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const perp = new THREE.Vector3().crossVectors(dirN, ref).normalize();

    const offsets =
      bond.order === 3 ? [-0.075, 0, 0.075] : bond.order === 2 ? [-0.052, 0.052] : [0];
    const radius = bond.order === 3 ? 0.026 : bond.order === 2 ? 0.031 : 0.044;

    for (const off of offsets) {
      const cyl = new THREE.Mesh(bondGeo, bondMat);
      cyl.scale.set(radius, len, radius);
      cyl.position.addVectors(pA, pB).multiplyScalar(0.5).addScaledVector(perp, off);
      cyl.quaternion.copy(quat);
      cyl.castShadow = true;
      group.add(cyl);
    }
  }

  return group;
}

export const AmarMolecule3D: React.FC<AmarMolecule3DProps> = ({
  reactionId,
  temperatureK,
  isSpontaneous,
}) => {
  const { tr } = useLanguage();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<'reactants' | 'products'>('reactants');
  const [webglFailed, setWebglFailed] = useState(false);

  const stateRef = useRef({ reactionId, temperatureK, isSpontaneous, phase });
  const resetCamFnRef = useRef<(() => void) | null>(null);
  const rebuildFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const prevRx = stateRef.current.reactionId;
    const prevPhase = stateRef.current.phase;
    stateRef.current = { reactionId, temperatureK, isSpontaneous, phase };
    if (prevRx !== reactionId || prevPhase !== phase) {
      rebuildFnRef.current?.();
    }
  }, [reactionId, temperatureK, isSpontaneous, phase]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createShivaStudioRenderer(container);
    if (!studio) {
      setWebglFailed(true);
      return;
    }

    const { renderer, isSoftwareGl, envMap, cleanupEnv } = studio;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    const isDark = () => document.documentElement.classList.contains('dark');
    let lastDark = isDark();
    scene.background = new THREE.Color(lastDark ? '#070D19' : '#F1F5F9');
    if (envMap) {
      scene.environment = envMap;
      scene.environmentIntensity = lastDark ? 1.0 : 0.85;
    }

    const width = Math.max(container.clientWidth || 500, 260);
    const height = Math.max(container.clientHeight || 280, 200);
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 30);
    camera.position.copy(DEFAULT_CAM_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.0;
    controls.maxDistance = 7.5;
    controls.target.copy(DEFAULT_TARGET);
    controls.update();

    resetCamFnRef.current = () => {
      camera.position.copy(DEFAULT_CAM_POS);
      controls.target.copy(DEFAULT_TARGET);
      controls.update();
    };

    // Lighting
    const hemi = new THREE.HemisphereLight('#E0F2FE', lastDark ? '#0F172A' : '#CBD5E1', lastDark ? 0.8 : 1.15);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#FFFFFF', 2.4);
    key.position.set(3.4, 4.6, 3.8);
    key.castShadow = !isSoftwareGl;
    scene.add(key);

    const rim = new THREE.DirectionalLight('#38BDF8', 1.4);
    rim.position.set(-3.2, 1.8, -2.5);
    scene.add(rim);

    addStudioSoftboxes(scene, isSoftwareGl, lastDark ? 'dark' : 'light');

    // Procedural Textures
    const deckLight = createLabDeckTexture(renderer, '#059669', 'light');
    const deckDark = createLabDeckTexture(renderer, '#10B981', 'dark');
    const brushedTex = createBrushedMetalTexture(renderer);
    const brushedNorm = createBrushedMetalNormalMap(renderer);
    const shadowTex = createRadialShadowTexture();
    const glowTex = createGlowSpriteTexture();

    // Reaction Chamber Pedestal
    const deckMat = new THREE.MeshStandardMaterial({
      map: lastDark ? deckDark : deckLight,
      roughness: lastDark ? 0.45 : 0.6,
      metalness: lastDark ? 0.35 : 0.12,
    });
    const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.15, 0.14, 56), deckMat);
    baseDisc.position.y = -1.25;
    baseDisc.receiveShadow = true;
    scene.add(baseDisc);

    const trimMat = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      map: brushedTex,
      normalMap: brushedNorm,
      normalScale: new THREE.Vector2(0.18, 0.18),
      metalness: 0.82,
      roughness: 0.28,
    });
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(2.06, 0.032, 12, 72), trimMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = -1.18;
    scene.add(baseRing);

    const statusRingMat = new THREE.MeshBasicMaterial({
      color: stateRef.current.isSpontaneous ? '#10B981' : '#F59E0B',
      transparent: true,
      opacity: 0.85,
    });
    const statusRing = new THREE.Mesh(new THREE.TorusGeometry(1.76, 0.022, 10, 72), statusRingMat);
    statusRing.rotation.x = Math.PI / 2;
    statusRing.position.y = -1.165;
    scene.add(statusRing);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.8),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.17;
    scene.add(shadowPlane);

    // Subtle glass containment ring
    const glassBand = new THREE.Mesh(
      new THREE.CylinderGeometry(2.02, 2.02, 0.34, 56, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: '#BAE6FD',
        transparent: true,
        opacity: 0.14,
        roughness: 0.1,
        metalness: 0.1,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    glassBand.position.y = -1.01;
    scene.add(glassBand);

    // Thermal energy particle cloud
    const PARTICLE_COUNT = 42;
    const particleGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(PARTICLE_COUNT * 3);
    const pSpeeds = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const r = 0.6 + Math.random() * 1.25;
      const a = Math.random() * Math.PI * 2;
      pPositions[i * 3] = Math.cos(a) * r;
      pPositions[i * 3 + 1] = -0.95 + Math.random() * 2.0;
      pPositions[i * 3 + 2] = Math.sin(a) * r;
      pSpeeds[i] = 0.3 + Math.random() * 0.7;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({
      size: 0.085,
      map: glowTex,
      color: '#34D399',
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Shared geometries/materials for molecules
    const atomGeo = new THREE.SphereGeometry(1, 32, 24);
    const haloGeo = new THREE.SphereGeometry(1, 18, 14);
    const bondGeo = new THREE.CylinderGeometry(1, 1, 1, 16);
    const bondMat = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      metalness: 0.72,
      roughness: 0.25,
    });

    const moleculeHolder = new THREE.Group();
    moleculeHolder.position.y = 0.08;
    scene.add(moleculeHolder);

    let currentMolGroup: THREE.Group | null = null;
    const rebuildMolecule = () => {
      if (currentMolGroup) {
        moleculeHolder.remove(currentMolGroup);
        currentMolGroup.traverse((obj) => {
          if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else if (obj.material !== bondMat) obj.material.dispose();
          }
        });
      }
      const rxSet = REACTION_3D[stateRef.current.reactionId][stateRef.current.phase];
      currentMolGroup = buildMoleculeGroup(rxSet, atomGeo, bondGeo, bondMat, haloGeo, glowTex);
      moleculeHolder.add(currentMolGroup);
    };

    rebuildFnRef.current = rebuildMolecule;
    rebuildMolecule();

    let resizeRafId = 0;
    let lastWidth = 0;
    let lastHeight = 0;
    const resizeObserver = new ResizeObserver(() => {
      if (resizeRafId) return;
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        if (disposed) return;
        const w = Math.max(container.clientWidth || 500, 240);
        const h = Math.max(container.clientHeight || 280, 180);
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
      const darkNow = isDark();
      if (darkNow !== lastDark) {
        lastDark = darkNow;
        scene.background = new THREE.Color(darkNow ? '#070D19' : '#F1F5F9');
        deckMat.map = darkNow ? deckDark : deckLight;
        deckMat.needsUpdate = true;
        hemi.intensity = darkNow ? 0.8 : 1.15;
        scene.environmentIntensity = darkNow ? 1.0 : 0.85;
      }

      const { temperatureK: temp, isSpontaneous: spont } = stateRef.current;
      const thermalFactor = Math.min(1.8, Math.max(0.15, (temp - 150) / 700));

      statusRingMat.color.set(spont ? '#10B981' : '#F59E0B');
      particleMat.color.set(spont ? '#34D399' : '#FBBF24');

      // Gentle float & rotation
      moleculeHolder.rotation.y = t * (0.28 + thermalFactor * 0.16);
      moleculeHolder.position.y = 0.08 + Math.sin(t * 1.4) * 0.06;

      // Thermal atom vibration
      if (currentMolGroup) {
        const amp = 0.008 + thermalFactor * 0.032;
        const freq = 4.0 + thermalFactor * 10.0;
        for (const child of currentMolGroup.children) {
          if (child.userData.isAtom && child.userData.basePos instanceof THREE.Vector3) {
            const b = child.userData.basePos;
            const ph = Number(child.userData.phase || 0);
            child.position.set(
              b.x + Math.sin(t * freq + ph) * amp,
              b.y + Math.cos(t * (freq * 1.13) + ph) * amp,
              b.z + Math.sin(t * (freq * 0.87) - ph) * amp
            );
          }
        }
      }

      // Thermal particle drift
      const pAttr = particleGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        let py = pAttr.getY(i) + 0.004 * pSpeeds[i] * (0.5 + thermalFactor * 1.5);
        if (py > 1.1) py = -0.95;
        pAttr.setY(i, py);
      }
      pAttr.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);

      scheduleNextLoopFrame(renderer, isSoftwareGl, animate, (id, timeout) => {
        timerId = id;
        isTimeout = timeout;
      });
    };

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
      atomGeo.dispose();
      haloGeo.dispose();
      bondGeo.dispose();
      bondMat.dispose();
      deckLight.dispose();
      deckDark.dispose();
      brushedTex.dispose();
      brushedNorm.dispose();
      shadowTex.dispose();
      glowTex.dispose();
      renderer.dispose();
      resetCamFnRef.current = null;
      rebuildFnRef.current = null;
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="h-[260px] w-full rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] flex items-center justify-center text-xs font-mono text-[#64748B]">
        WebGL unavailable
      </div>
    );
  }

  return (
    <div className="relative h-[260px] sm:h-[290px] w-full rounded-lg overflow-hidden border border-[#CBD5E1] dark:border-[#262A33] bg-[#F1F5F9] dark:bg-[#070D19]">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      <div className="pointer-events-none absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-white/90 dark:bg-[#0F172A]/90 border border-[#CBD5E1] dark:border-[#262A33] text-[10px] font-mono text-[#0F172A] dark:text-[#E2E8F0]">
        CPK 3D · {temperatureK} K
      </div>

      {/* Switch Reactants / Products + Reset */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-white/90 dark:bg-[#0F172A]/90 border border-[#CBD5E1] dark:border-[#262A33] rounded-md p-0.5">
          <button
            type="button"
            onClick={() => setPhase('reactants')}
            className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer transition-colors ${
              phase === 'reactants'
                ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] font-semibold'
                : 'text-[#475569] dark:text-[#94A3B8]'
            }`}
          >
            {tr('Реагенты', 'Урвалж', 'Reactants')}
          </button>
          <button
            type="button"
            onClick={() => setPhase('products')}
            className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer transition-colors ${
              phase === 'products'
                ? 'bg-[#059669] text-white font-semibold'
                : 'text-[#475569] dark:text-[#94A3B8]'
            }`}
          >
            {tr('Продукты', 'Бүтээгдэхүүн', 'Products')}
          </button>
        </div>

        <button
          type="button"
          onClick={() => resetCamFnRef.current?.()}
          className="px-2 py-1 rounded-md bg-white/90 dark:bg-[#0F172A]/90 border border-[#CBD5E1] dark:border-[#262A33] text-[10px] font-mono text-[#334155] dark:text-[#CBD5E1] flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>{tr('Вид', 'Харах', 'Reset')}</span>
        </button>
      </div>
    </div>
  );
};
