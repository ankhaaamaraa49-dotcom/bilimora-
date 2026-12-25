import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Sparkles, Compass, RotateCw, ArrowRight } from 'lucide-react';
import {
  addStudioSoftboxes,
  createDegreeDialTexture,
  createGlowSpriteTexture,
  createRoomEnvironmentMap,
  detectSoftwareWebGL,
  disposeObjectTree,
  scheduleNextLoopFrame,
} from './shiva/three/shiva3dShared.ts';

import { useLanguage } from '../i18n/LanguageContext.tsx';
import { getDiscoveryCategoryLabel } from '../i18n/catalogTranslations.ts';

interface ConstellationStar {
  id: string;
  name: string;
  nameMn: string;
  nameEn: string;
  discovery: string;
  discoveryMn: string;
  discoveryEn: string;
  who: string;
  whoMn: string;
  whoEn: string;
  year: string;
  category: string;
  x: number;
  y: number;
  z: number;
  color: string;
}

const CELESTIAL_STARS: ConstellationStar[] = [
  {
    id: 'c1',
    name: 'Альфа Познания',
    nameMn: 'Мэдлэгийн Альфа',
    nameEn: 'Alpha of Knowledge',
    discovery: 'Закон всемирного тяготения',
    discoveryMn: 'Бүх ертөнцийн таталцлын хууль',
    discoveryEn: 'Law of Universal Gravitation',
    who: 'Исаак Ньютон',
    whoMn: 'Исаак Ньютон',
    whoEn: 'Isaac Newton',
    year: '1687',
    category: 'Физика',
    x: 0,
    y: 1.35,
    z: 0.2,
    color: '#38bdf8',
  },
  {
    id: 'c2',
    name: 'Сириус Истины',
    nameMn: 'Үнэний Сириус',
    nameEn: 'Sirius of Truth',
    discovery: 'Общая теория относительности',
    discoveryMn: 'Харьцангуйн ерөнхий онол',
    discoveryEn: 'General Theory of Relativity',
    who: 'Альберт Эйнштейн',
    whoMn: 'Альберт Эйнштейн',
    whoEn: 'Albert Einstein',
    year: '1915',
    category: 'Физика',
    x: 1.05,
    y: 0.78,
    z: 0.55,
    color: '#60a5fa',
  },
  {
    id: 'c3',
    name: 'Вега Разума',
    nameMn: 'Оюун ухааны Вега',
    nameEn: 'Vega of Reason',
    discovery: 'Квант действия и формула Планка',
    discoveryMn: 'Үйлдлийн квант ба Планкийн томьёо',
    discoveryEn: "Quantum of Action & Planck's Formula",
    who: 'Макс Планк',
    whoMn: 'Макс Планк',
    whoEn: 'Max Planck',
    year: '1900',
    category: 'Физика',
    x: 1.25,
    y: -0.45,
    z: -0.35,
    color: '#a78bfa',
  },
  {
    id: 'c4',
    name: 'Полярная Мысли',
    nameMn: 'Сэтгэлгээний Алтан Гадас',
    nameEn: 'Polaris of Thought',
    discovery: 'Двойная спираль ДНК',
    discoveryMn: 'ДНХ-ийн давхар мушгиа',
    discoveryEn: 'DNA Double Helix',
    who: 'Уотсон, Крик, Франклин',
    whoMn: 'Уотсон, Крик, Франклин',
    whoEn: 'Watson, Crick, Franklin',
    year: '1953',
    category: 'Биология',
    x: -0.3,
    y: -1.25,
    z: 0.65,
    color: '#34d399',
  },
  {
    id: 'c5',
    name: 'Антарес Логики',
    nameMn: 'Логикийн Антарес',
    nameEn: 'Antares of Logic',
    discovery: 'Машина Тьюринга',
    discoveryMn: 'Тьюрингийн машин',
    discoveryEn: 'Turing Machine',
    who: 'Алан Тьюринг',
    whoMn: 'Алан Тьюринг',
    whoEn: 'Alan Turing',
    year: '1936',
    category: 'Информатика',
    x: -1.15,
    y: -0.55,
    z: -0.45,
    color: '#f59e0b',
  },
  {
    id: 'c6',
    name: 'Бетельгейзе Закона',
    nameMn: 'Хуулийн Бетельгейзе',
    nameEn: 'Betelgeuse of Law',
    discovery: 'Периодический закон элементов',
    discoveryMn: 'Элементүүдийн үелэх хууль',
    discoveryEn: 'Periodic Law of Elements',
    who: 'Дмитрий Менделеев',
    whoMn: 'Дмитрий Менделеев',
    whoEn: 'Dmitri Mendeleev',
    year: '1869',
    category: 'Химия',
    x: -1.05,
    y: 0.85,
    z: 0.35,
    color: '#f472b6',
  },
];

const _originVec = new THREE.Vector3(0, 0, 0);
const _starRayMouse = new THREE.Vector2();
const _starRaycaster = new THREE.Raycaster();
const _constTmp = new THREE.Vector3();

interface CelestialMap3DProps {
  onSelectCategory?: (category: string) => void;
  onExploreKnowledge?: () => void;
  className?: string;
}

export const CelestialMap3D: React.FC<CelestialMap3DProps> = ({
  onSelectCategory,
  onExploreKnowledge,
  className = '',
}) => {
  const { lang, tr } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeStar, setActiveStar] = useState<ConstellationStar>(CELESTIAL_STARS[0]);
  const [isSpinningFast, setIsSpinningFast] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const celestialGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const starMeshesRef = useRef<Array<{ obj: THREE.Object3D; star: ConstellationStar }>>([]);
  const isDraggingRef = useRef(false);
  const pointerDownPosRef = useRef({ x: 0, y: 0 });
  const previousMousePositionRef = useRef({ x: 0, y: 0 });
  const spinTargetAngleRef = useRef<number | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 440;
    const height = container.clientHeight || 390;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 4.45);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    const { envMap, cleanupEnv } = createRoomEnvironmentMap(renderer);
    if (envMap) scene.environment = envMap;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // 3-Point Studio Lighting Rig for Brass & Crystal Reflections
    const hemiLight = new THREE.HemisphereLight('#E0F2FE', '#1E293B', 0.9);
    scene.add(hemiLight);
    const keyLight = new THREE.DirectionalLight('#FFFBEB', 2.0);
    keyLight.position.set(3.5, 4.5, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#38BDF8', 1.45);
    rimLight.position.set(-4, -2.5, -3.5);
    scene.add(rimLight);

    const fillWarm = new THREE.DirectionalLight('#FEF3C7', 0.5);
    fillWarm.position.set(-3.5, 2.6, 3.2);
    scene.add(fillWarm);

    addStudioSoftboxes(scene, isSoftwareGl, 'light');

    const celestialGroup = new THREE.Group();
    scene.add(celestialGroup);
    celestialGroupRef.current = celestialGroup;

    // 1. 1,600 Crisp Circular Glow Starfield
    const starCount = 1600;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const colorPalette = [
      new THREE.Color('#1E293B'),
      new THREE.Color('#2563EB'),
      new THREE.Color('#0284C7'),
      new THREE.Color('#D97706'),
      new THREE.Color('#7C3AED'),
    ];

    for (let i = 0; i < starCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = 2.15 + Math.random() * 2.9;

      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = r * Math.cos(phi);

      const c = colorPalette[i % colorPalette.length];
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }

    const glowTex = createGlowSpriteTexture();
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMaterial = new THREE.PointsMaterial({
      size: 0.068,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    celestialGroup.add(new THREE.Points(starGeometry, starMaterial));

    // 2. Observatory Brass & Titanium Armillary Gimbal Assembly
    const dialTex = createDegreeDialTexture(renderer, '#D97706', '#451A03');
    const brushedGoldMat = new THREE.MeshPhysicalMaterial({
      color: '#F59E0B',
      metalness: 0.92,
      roughness: 0.2,
      clearcoat: 0.45,
    });
    const engravedBrassBandMat = new THREE.MeshPhysicalMaterial({
      map: dialTex,
      color: '#FEF3C7',
      metalness: 0.86,
      roughness: 0.24,
      clearcoat: 0.4,
      side: THREE.DoubleSide,
    });
    const anodizedTitaniumMat = new THREE.MeshPhysicalMaterial({
      color: '#475569',
      metalness: 0.9,
      roughness: 0.22,
      clearcoat: 0.5,
    });
    const sapphireRingMat = new THREE.MeshPhysicalMaterial({
      color: '#2563EB',
      emissive: new THREE.Color('#1D4ED8'),
      emissiveIntensity: 0.28,
      metalness: 0.78,
      roughness: 0.16,
      clearcoat: 0.8,
    });

    // Outer Ecliptic Engraved Brass Band + Rim Borders
    const eclipticGroup = new THREE.Group();
    eclipticGroup.rotation.set(0.32, 0.2, 0.18);
    const eclipticBand = new THREE.Mesh(
      new THREE.CylinderGeometry(1.92, 1.92, 0.11, 72, 1, true),
      engravedBrassBandMat
    );
    eclipticGroup.add(eclipticBand);
    [-0.056, 0.056].forEach((ry) => {
      const edge = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.011, 10, 84), brushedGoldMat);
      edge.rotation.x = Math.PI / 2;
      edge.position.y = ry;
      eclipticGroup.add(edge);
    });
    celestialGroup.add(eclipticGroup);

    // Gimbal Meridian Rings + Trunnion Pivot Bearings
    const innerGimbal = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.016, 12, 84), sapphireRingMat);
    innerGimbal.rotation.set(Math.PI / 2 + 0.25, 0.4, 0);
    celestialGroup.add(innerGimbal);

    const midGimbal = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.018, 12, 84), brushedGoldMat);
    midGimbal.rotation.set(-Math.PI / 3.4, -0.35, 0.25);
    celestialGroup.add(midGimbal);

    const polarFrame = new THREE.Group();
    const polarRing = new THREE.Mesh(new THREE.TorusGeometry(2.04, 0.018, 12, 96), anodizedTitaniumMat);
    polarFrame.add(polarRing);

    // Axis Rod + Finials + Equatorial Trunnions on Polar Frame
    const axisRod = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 4.18, 12), brushedGoldMat);
    polarFrame.add(axisRod);
    [-1, 1].forEach((dir) => {
      const trunnion = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.06, 16), brushedGoldMat);
      trunnion.position.y = dir * 2.04;
      polarFrame.add(trunnion);
      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), sapphireRingMat);
      finial.position.y = dir * 2.13;
      polarFrame.add(finial);

      const eqClamp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), brushedGoldMat);
      eqClamp.position.x = dir * 2.04;
      polarFrame.add(eqClamp);
    });
    celestialGroup.add(polarFrame);

    // 3. Smooth Luminous Constellation Spline Tube + 12 Traveling Light Pulses
    const splinePoints = CELESTIAL_STARS.map((s) => new THREE.Vector3(s.x, s.y, s.z));
    const constellationCurve = new THREE.CatmullRomCurve3(splinePoints, true);
    const tubeGeo = new THREE.TubeGeometry(constellationCurve, 84, 0.012, 8, true);
    const tubeMat = new THREE.MeshPhysicalMaterial({
      color: '#2563EB',
      emissive: new THREE.Color('#38BDF8'),
      emissiveIntensity: 0.6,
      transparent: true,
      opacity: 0.56,
      roughness: 0.2,
    });
    celestialGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

    const constellationPulses: Array<{ orb: THREE.Mesh; phase: number; speed: number }> = [];
    const pulseOrbGeo = new THREE.SphereGeometry(0.022, 10, 10);
    const pulseOrbMat = new THREE.MeshBasicMaterial({ color: '#FDE047' });
    for (let p = 0; p < 12; p++) {
      const orb = new THREE.Mesh(pulseOrbGeo, pulseOrbMat);
      celestialGroup.add(orb);
      constellationPulses.push({ orb, phase: p / 12, speed: 0.14 });
    }

    // 4. Multi-Part Spectral Star Beacons (Crystal Core + Corona Halo + Accretion Ring + Moonlet)
    starMeshesRef.current = [];
    const starHalos: Array<{ mesh: THREE.Mesh; phase: number }> = [];
    const starMoonlets: Array<{ pivot: THREE.Group; speed: number }> = [];

    CELESTIAL_STARS.forEach((s, idx) => {
      const starGroup = new THREE.Group();
      starGroup.position.set(s.x, s.y, s.z);

      const starMat = new THREE.MeshPhysicalMaterial({
        color: s.color,
        emissive: new THREE.Color(s.color),
        emissiveIntensity: 0.85,
        roughness: 0.14,
        metalness: 0.25,
        clearcoat: 1.0,
      });
      const starMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.082, 0), starMat);
      starGroup.add(starMesh);

      // Tilted miniature planetary / spectral ring
      const orbRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.125, 0.008, 8, 28),
        brushedGoldMat
      );
      orbRing.rotation.set(Math.PI / 2.6 + idx * 0.3, idx * 0.5, 0);
      starGroup.add(orbRing);

      // Orbiting moonlet
      const moonPivot = new THREE.Group();
      moonPivot.rotation.copy(orbRing.rotation);
      const moonlet = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 10, 10),
        new THREE.MeshBasicMaterial({ color: '#FFFFFF' })
      );
      moonlet.position.set(0.125, 0, 0);
      moonPivot.add(moonlet);
      starGroup.add(moonPivot);
      starMoonlets.push({ pivot: moonPivot, speed: 1.3 + idx * 0.18 });

      // Radial halo disc
      const haloMesh = new THREE.Mesh(
        new THREE.RingGeometry(0.095, 0.145, 28),
        new THREE.MeshBasicMaterial({
          color: s.color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.62,
        })
      );
      haloMesh.lookAt(_originVec);
      starGroup.add(haloMesh);
      starHalos.push({ mesh: haloMesh, phase: idx * 0.9 });

      // Raycast hit volume
      const hitVolume = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 10, 10),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
      );
      starGroup.add(hitVolume);

      celestialGroup.add(starGroup);
      starMeshesRef.current.push({ obj: starGroup, star: s });
    });

    // 5. Layered Faceted Quantum Core Astrolabe (Inner Amber Core + Sapphire Shell + Triple Gyro Rings)
    const coreAssembly = new THREE.Group();
    const innerCoreMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 1),
      new THREE.MeshPhysicalMaterial({
        color: '#F59E0B',
        emissive: new THREE.Color('#D97706'),
        emissiveIntensity: 1.2,
        roughness: 0.12,
        metalness: 0.5,
      })
    );
    coreAssembly.add(innerCoreMesh);

    const outerCoreShell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.21, 1),
      new THREE.MeshPhysicalMaterial({
        color: '#38BDF8',
        emissive: new THREE.Color('#1D4ED8'),
        emissiveIntensity: 0.45,
        roughness: 0.06,
        metalness: 0.18,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.62,
      })
    );
    coreAssembly.add(outerCoreShell);

    const coreGyroA = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.011, 10, 42), brushedGoldMat);
    coreGyroA.rotation.x = Math.PI / 3;
    coreAssembly.add(coreGyroA);

    const coreGyroB = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.009, 10, 42), sapphireRingMat);
    coreGyroB.rotation.set(-Math.PI / 4, Math.PI / 5, 0);
    coreAssembly.add(coreGyroB);

    celestialGroup.add(coreAssembly);

    const clock = new THREE.Clock();
    let timerId = 0;
    let timerIsTimeout = false;
    let disposed = false;

    const animate = () => {
      if (disposed) return;
      const time = clock.getElapsedTime();

      if (celestialGroupRef.current) {
        if (spinTargetAngleRef.current !== null) {
          const diff = spinTargetAngleRef.current - celestialGroupRef.current.rotation.y;
          if (Math.abs(diff) > 0.04) {
            celestialGroupRef.current.rotation.y += diff * 0.08;
          } else {
            spinTargetAngleRef.current = null;
            setIsSpinningFast(false);
          }
        } else if (!isDraggingRef.current) {
          celestialGroupRef.current.rotation.y += 0.0018;
          celestialGroupRef.current.rotation.x += 0.00035;
        }

        innerCoreMesh.scale.setScalar(1 + Math.sin(time * 2.4) * 0.08);
        innerCoreMesh.rotation.y += 0.018;
        outerCoreShell.rotation.y -= 0.009;
        outerCoreShell.rotation.x += 0.005;
        coreGyroA.rotation.z -= 0.014;
        coreGyroB.rotation.x += 0.011;
        eclipticGroup.rotation.y += 0.0018;
        innerGimbal.rotation.z += 0.0024;
        midGimbal.rotation.z -= 0.0019;
      }

      for (const h of starHalos) {
        h.mesh.scale.setScalar(1 + Math.sin(time * 2.6 + h.phase) * 0.16);
      }
      for (const sm of starMoonlets) {
        sm.pivot.rotation.y = time * sm.speed;
      }
      for (const cp of constellationPulses) {
        const t = (time * cp.speed + cp.phase) % 1;
        constellationCurve.getPointAt(t, _constTmp);
        cp.orb.position.copy(_constTmp);
      }

      renderer.render(scene, camera);

      scheduleNextLoopFrame(renderer, isSoftwareGl, animate, (id, isT) => {
        timerId = id;
        timerIsTimeout = isT;
      });
    };

    animate();

    let resizeRafId = 0;
    let lastWidth = 0;
    let lastHeight = 0;
    const handleResize = () => {
      if (resizeRafId) return;
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        if (disposed || !container) return;
        const newWidth = container.clientWidth;
        const newHeight = container.clientHeight;
        if (!newWidth || !newHeight || (newWidth === lastWidth && newHeight === lastHeight)) return;
        lastWidth = newWidth;
        lastHeight = newHeight;
        camera.aspect = newWidth / newHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(newWidth, newHeight);
      });
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      if (timerIsTimeout) window.clearTimeout(timerId);
      else cancelAnimationFrame(timerId);
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      disposeObjectTree(scene);
      cleanupEnv();
      renderer.dispose();
    };
  }, []);

  const raycastStar = (clientX: number, clientY: number): ConstellationStar | null => {
    const container = containerRef.current;
    const camera = cameraRef.current;
    if (!container || !camera) return null;

    const rect = container.getBoundingClientRect();
    _starRayMouse.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );

    _starRaycaster.setFromCamera(_starRayMouse, camera);
    const roots = starMeshesRef.current.map((s) => s.obj);
    const hits = _starRaycaster.intersectObjects(roots, true);
    if (hits.length > 0) {
      let cur: THREE.Object3D | null = hits[0].object;
      while (cur) {
        const found = starMeshesRef.current.find((s) => s.obj === cur);
        if (found) return found.star;
        cur = cur.parent;
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current || !celestialGroupRef.current) return;
    const deltaX = e.clientX - previousMousePositionRef.current.x;
    const deltaY = e.clientY - previousMousePositionRef.current.y;
    celestialGroupRef.current.rotation.y += deltaX * 0.006;
    celestialGroupRef.current.rotation.x += deltaY * 0.005;
    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}

    const movedDist = Math.hypot(
      e.clientX - pointerDownPosRef.current.x,
      e.clientY - pointerDownPosRef.current.y
    );
    if (movedDist < 5) {
      const hit = raycastStar(e.clientX, e.clientY);
      if (hit) {
        setActiveStar(hit);
      }
    }
  };

  const handleSpinClick = () => {
    if (celestialGroupRef.current && spinTargetAngleRef.current === null) {
      setIsSpinningFast(true);
      spinTargetAngleRef.current = celestialGroupRef.current.rotation.y + Math.PI * 2;
    }
  };

  return (
    <div className={`w-full flex flex-col select-none ${className}`}>
      <div
        className="relative w-full h-[340px] sm:h-[360px] rounded-lg overflow-hidden border border-[#E2E8F0] dark:border-[#283852] bg-[#F8FAFC] dark:bg-[#0B1220] cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        title={tr(
          'Интерактивная звёздная карта открытий',
          'Нээлтүүдийн интерактив одны зураг',
          'Interactive star map of discoveries'
        )}
      >
        <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between pointer-events-auto z-10">
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#475569] dark:text-[#CBD5E1]">
            {tr('Звёздная карта · 1 600 звёзд', 'Одны зураг · 1 600 од', 'Star Map · 1,600 stars')}
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleSpinClick();
            }}
            className="px-2.5 py-1 rounded-md bg-white hover:bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0] dark:bg-[#101827] dark:hover:bg-[#182438] dark:text-[#F1F5F9] dark:border-white/15 text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <RotateCw className={`w-3 h-3 ${isSpinningFast ? 'animate-spin' : ''}`} />
            <span>{tr('Орбита', 'Тойрог', 'Orbit')}</span>
          </button>
        </div>

        <div ref={containerRef} className="w-full h-full" />

        {contextLost && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#F8FAFC] dark:bg-[#101827] text-[#0F172A] dark:text-[#F1F5F9]">
            <Sparkles className="w-10 h-10 text-[#2563EB] mb-2" />
            <p className="text-sm font-editorial">
              {tr('Созвездие фундаментальной науки', 'Суурь шинжлэх ухааны оддын орд', 'Constellation of Fundamental Science')}
            </p>
          </div>
        )}

        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] text-[#475569] dark:text-[#CBD5E1] pointer-events-none z-10">
          <span className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>
              {tr('Выберите звезду созвездия', 'Одны ордны од сонгоно уу', 'Select a constellation star')}
            </span>
          </span>
          <span className="font-mono">{tr('700+ открытий', '700+ нээлт', '700+ discoveries')}</span>
        </div>
      </div>

      {/* Star Selection Row */}
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {CELESTIAL_STARS.map((star) => {
          const isSelected = activeStar.id === star.id;
          const localizedWho = tr(star.who, star.whoMn, star.whoEn);
          return (
            <button
              key={star.id}
              onClick={() => setActiveStar(star)}
              className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#2563EB]/10 border-[#2563EB] text-[#0F172A] dark:text-[#F1F5F9]'
                  : 'bg-[#FFFFFF] dark:bg-[#182438] border-[#E2E8F0] dark:border-[#283852] text-[#475569] dark:text-[#94A3B8] hover:border-[#2563EB]/50'
              }`}
            >
              <div className="text-[11px] font-semibold truncate">{localizedWho.split(',')[0]}</div>
            </button>
          );
        })}
      </div>

      {/* Active Star Details */}
      <div className="mt-2.5 p-3 rounded-lg bg-[#FFFFFF] dark:bg-[#182438] border border-[#E2E8F0] dark:border-[#283852] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
            {tr(activeStar.discovery, activeStar.discoveryMn, activeStar.discoveryEn)}{' '}
            <span className="font-mono text-[#64748B] dark:text-[#94A3B8]">· {activeStar.year}</span>
          </div>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
            {tr(activeStar.who, activeStar.whoMn, activeStar.whoEn)} · {getDiscoveryCategoryLabel(activeStar.category, lang)}
          </p>
        </div>
        <button
          onClick={() => {
            if (onSelectCategory) onSelectCategory(activeStar.category);
            else if (onExploreKnowledge) onExploreKnowledge();
          }}
          className="px-3 py-1.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-semibold shrink-0 flex items-center gap-1 cursor-pointer transition-colors"
        >
          <span>{tr('Каталог', 'Каталог', 'Catalog')}</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
