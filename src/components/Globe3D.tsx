import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Compass, RotateCw, Globe as GlobeIcon, ArrowRight } from 'lucide-react';
import {
  addStudioSoftboxes,
  createDegreeDialTexture,
  createEarthTexturePack,
  createGlowSpriteTexture,
  createRoomEnvironmentMap,
  detectSoftwareWebGL,
  disposeObjectTree,
  scheduleNextLoopFrame,
} from './shiva/three/shiva3dShared.ts';

import { useLanguage } from '../i18n/LanguageContext.tsx';
import { getDiscoveryCategoryLabel } from '../i18n/catalogTranslations.ts';

interface Hotspot {
  id: string;
  name: string;
  nameMn: string;
  nameEn: string;
  category: string;
  lat: number;
  lon: number;
  description: string;
  descriptionMn: string;
  descriptionEn: string;
  color: string;
}

const KNOWLEDGE_HOTSPOTS: Hotspot[] = [
  {
    id: 'physics',
    name: 'Фундаментальная физика',
    nameMn: 'Суурь физик',
    nameEn: 'Fundamental Physics',
    category: 'Физика',
    lat: 52,
    lon: 13,
    description: 'Квантовая механика, теория относительности и оптика',
    descriptionMn: 'Квант механик, харьцангуйн онол ба оптик',
    descriptionEn: 'Quantum mechanics, relativity theory, and optics',
    color: '#38bdf8',
  },
  {
    id: 'astronomy',
    name: 'Астрономия и космос',
    nameMn: 'Одон орон ба сансар',
    nameEn: 'Astronomy & Space',
    category: 'Астрономия',
    lat: 38,
    lon: -77,
    description: 'Орбиты планет, телескопы и эволюция Вселенной',
    descriptionMn: 'Гарагуудын тойрог зам, дуран авай ба Орчлон ертөнцийн хувьсал',
    descriptionEn: 'Planetary orbits, telescopes, and cosmic evolution',
    color: '#60a5fa',
  },
  {
    id: 'history',
    name: 'История цивилизаций',
    nameMn: 'Иргэншлийн түүх',
    nameEn: 'History of Civilizations',
    category: 'История',
    lat: 37,
    lon: 23,
    description: 'Античность, эпоха Просвещения и научные революции',
    descriptionMn: 'Эртний үе, Соён гэгээрлийн эрин ба шинжлэх ухааны хувьсгал',
    descriptionEn: 'Antiquity, the Enlightenment, and scientific revolutions',
    color: '#f59e0b',
  },
  {
    id: 'biology',
    name: 'Биосфера и генетика',
    nameMn: 'Биосфер ба генетик',
    nameEn: 'Biosphere & Genetics',
    category: 'Биология',
    lat: -3,
    lon: -60,
    description: 'ДНК, эволюция Дарвина и клеточная биохимия',
    descriptionMn: 'ДНХ, Дарвины хувьсал ба эсийн биохими',
    descriptionEn: 'DNA, Darwinian evolution, and cellular biochemistry',
    color: '#34d399',
  },
  {
    id: 'tech',
    name: 'Алгоритмы и ИИ',
    nameMn: 'Алгоритм ба хиймэл оюун',
    nameEn: 'Algorithms & AI',
    category: 'Информатика',
    lat: 35,
    lon: 139,
    description: 'Вычислимость Тьюринга, микропроцессоры и криптография',
    descriptionMn: 'Тьюрингийн тооцоолол, микропроцессор ба криптограф',
    descriptionEn: 'Turing computability, microprocessors, and cryptography',
    color: '#a78bfa',
  },
  {
    id: 'chemistry',
    name: 'Химия и элементы',
    nameMn: 'Хими ба элементүүд',
    nameEn: 'Chemistry & Elements',
    category: 'Химия',
    lat: 59,
    lon: 30,
    description: 'Периодический закон Менделеева и строение вещества',
    descriptionMn: 'Менделеевийн үелэх хууль ба бодисын бүтэц',
    descriptionEn: "Mendeleev's periodic law and the structure of matter",
    color: '#f472b6',
  },
];

const _globeUp = new THREE.Vector3(0, 1, 0);
const _rayMouse = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _tmpVec = new THREE.Vector3();

interface Globe3DProps {
  onSelectCategory?: (category: string) => void;
  onExploreKnowledge?: () => void;
  className?: string;
}

export const Globe3D: React.FC<Globe3DProps> = ({
  onSelectCategory,
  onExploreKnowledge,
  className = '',
}) => {
  const { lang, tr } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeHotspot, setActiveHotspot] = useState<Hotspot>(KNOWLEDGE_HOTSPOTS[0]);
  const [isSpinningFast, setIsSpinningFast] = useState(false);
  const [isWebGlSupported, setIsWebGlSupported] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const globeGroupRef = useRef<THREE.Group | null>(null);
  const cloudsRef = useRef<THREE.Mesh | null>(null);
  const markerMeshesRef = useRef<Array<{ obj: THREE.Object3D; spot: Hotspot }>>([]);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const isDraggingRef = useRef(false);
  const pointerDownPosRef = useRef({ x: 0, y: 0 });
  const previousMousePositionRef = useRef({ x: 0, y: 0 });
  const spinTargetAngleRef = useRef<number | null>(null);

  const latLonToVector3 = (lat: number, lon: number, radius: number): THREE.Vector3 => {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);
    const x = -(radius * Math.sin(phi) * Math.cos(theta));
    const z = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);
    return new THREE.Vector3(x, y, z);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 440;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(37, width / height, 0.1, 100);
    camera.position.set(0, 0.36, 3.62);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setIsWebGlSupported(false);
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

    // 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#E0F2FE', '#1E293B', 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFFBEB', 2.0);
    sunLight.position.set(4.5, 3.2, 4.2);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#38BDF8', 1.38);
    rimLight.position.set(-4.2, -1.8, -3.2);
    scene.add(rimLight);

    const fillWarm = new THREE.DirectionalLight('#FDE68A', 0.55);
    fillWarm.position.set(-3.4, 2.2, 3.6);
    scene.add(fillWarm);

    addStudioSoftboxes(scene, isSoftwareGl, 'light');

    const globeGroup = new THREE.Group();
    globeGroup.rotation.x = 0.22;
    scene.add(globeGroup);
    globeGroupRef.current = globeGroup;

    // 1. Multi-Map PBR Earth (Bathymetry Albedo + Specular Ocean RoughnessMap + Continental BumpMap)
    const {
      map: earthMap,
      roughnessMap: earthRoughMap,
      bumpMap: earthBumpMap,
      cloudsMap,
    } = createEarthTexturePack(renderer);

    const earthMaterial = new THREE.MeshPhysicalMaterial({
      map: earthMap,
      roughnessMap: earthRoughMap,
      bumpMap: earthBumpMap,
      bumpScale: 0.032,
      roughness: 0.72,
      metalness: 0.08,
      clearcoat: 0.24,
      clearcoatRoughness: 0.28,
      emissive: new THREE.Color('#082F49'),
      emissiveIntensity: 0.14,
    });
    const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(1.0, 64, 64), earthMaterial);
    globeGroup.add(earthMesh);

    // 2. Wispy Animated Cloud Deck
    const cloudsMaterial = new THREE.MeshStandardMaterial({
      map: cloudsMap,
      transparent: true,
      opacity: 0.56,
      roughness: 0.95,
      depthWrite: false,
    });
    const cloudsMesh = new THREE.Mesh(new THREE.SphereGeometry(1.018, 48, 48), cloudsMaterial);
    globeGroup.add(cloudsMesh);
    cloudsRef.current = cloudsMesh;

    // 3. Fresnel Atmospheric Limb Glow
    const atmosphereMaterial = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.70 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.35);
          gl_FragColor = vec4(0.18, 0.48, 0.96, 0.36) * intensity;
        }
      `,
      blending: THREE.NormalBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    globeGroup.add(new THREE.Mesh(new THREE.SphereGeometry(1.078, 48, 48), atmosphereMaterial));

    // 4. Calibrated Brass & Titanium Observatory Cradle (Equatorial Degree Band + Meridian Rim + Polar Caps)
    const dialTex = createDegreeDialTexture(renderer, '#F59E0B', '#451A03');
    const brassBandMat = new THREE.MeshPhysicalMaterial({
      map: dialTex,
      color: '#FDE68A',
      metalness: 0.88,
      roughness: 0.24,
      clearcoat: 0.45,
      side: THREE.DoubleSide,
    });
    const titaniumMat = new THREE.MeshPhysicalMaterial({
      color: '#94A3B8',
      metalness: 0.9,
      roughness: 0.2,
      clearcoat: 0.4,
    });
    const brassRingMat = new THREE.MeshPhysicalMaterial({
      color: '#D97706',
      metalness: 0.92,
      roughness: 0.2,
      clearcoat: 0.5,
    });

    const meridianGroup = new THREE.Group();
    const meridianRim = new THREE.Mesh(new THREE.TorusGeometry(1.13, 0.011, 12, 96), titaniumMat);
    meridianGroup.add(meridianRim);

    const eqBand = new THREE.Mesh(
      new THREE.CylinderGeometry(1.155, 1.155, 0.042, 72, 1, true),
      brassBandMat
    );
    meridianGroup.add(eqBand);

    [-0.022, 0.022].forEach((by) => {
      const edgeRim = new THREE.Mesh(new THREE.TorusGeometry(1.155, 0.005, 8, 72), brassRingMat);
      edgeRim.rotation.x = Math.PI / 2;
      edgeRim.position.y = by;
      meridianGroup.add(edgeRim);
    });

    // North & South Polar Axis Gimbal Spindles
    [-1, 1].forEach((dir) => {
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 12), brassRingMat);
      axle.position.y = dir * 1.09;
      meridianGroup.add(axle);
      const bearing = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.028, 16), titaniumMat);
      bearing.position.y = dir * 1.13;
      meridianGroup.add(bearing);
      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), brassRingMat);
      finial.position.y = dir * 1.21;
      meridianGroup.add(finial);
    });
    globeGroup.add(meridianGroup);

    // 5. Dual Telemetry Orbital Rings
    const orbitRingA = new THREE.Mesh(
      new THREE.TorusGeometry(1.27, 0.0055, 8, 96),
      new THREE.MeshBasicMaterial({ color: '#2563EB', transparent: true, opacity: 0.36 })
    );
    orbitRingA.rotation.set(Math.PI / 2.35, 0.35, 0);
    globeGroup.add(orbitRingA);

    const orbitRingB = new THREE.Mesh(
      new THREE.TorusGeometry(1.34, 0.0045, 8, 96),
      new THREE.MeshBasicMaterial({ color: '#0EA5E9', transparent: true, opacity: 0.24 })
    );
    orbitRingB.rotation.set(-Math.PI / 3.1, 0.65, 0.2);
    globeGroup.add(orbitRingB);

    // 6. Orbiting Multi-Part Research Satellite on Orbit Ring A
    const satPivot = new THREE.Group();
    satPivot.rotation.copy(orbitRingA.rotation);
    globeGroup.add(satPivot);

    const satellite = new THREE.Group();
    satellite.position.set(1.27, 0, 0);
    const satBusMat = new THREE.MeshPhysicalMaterial({
      color: '#F59E0B',
      metalness: 0.88,
      roughness: 0.24,
      clearcoat: 0.4,
    });
    const solarPanelMat = new THREE.MeshPhysicalMaterial({
      color: '#1D4ED8',
      emissive: new THREE.Color('#0284C7'),
      emissiveIntensity: 0.35,
      metalness: 0.55,
      roughness: 0.14,
      clearcoat: 0.9,
    });
    const satBus = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.072, 6), satBusMat);
    satellite.add(satBus);

    // Twin solar wings with truss rods
    [-1, 1].forEach((dir) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.04, 6), titaniumMat);
      strut.rotation.z = Math.PI / 2;
      strut.position.x = dir * 0.048;
      satellite.add(strut);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.005, 0.048), solarPanelMat);
      wing.position.x = dir * 0.105;
      satellite.add(wing);
    });

    // Parabolic telemetry dish pointing inward toward Earth
    const dishProfile = [
      new THREE.Vector2(0.002, 0),
      new THREE.Vector2(0.022, 0.008),
      new THREE.Vector2(0.032, 0.022),
    ];
    const satDish = new THREE.Mesh(new THREE.LatheGeometry(dishProfile, 16), titaniumMat);
    satDish.rotation.z = Math.PI / 2;
    satDish.position.set(-0.042, 0, 0);
    satellite.add(satDish);

    const satBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#38BDF8' })
    );
    satBeacon.position.set(0, 0.046, 0);
    satellite.add(satBeacon);
    satPivot.add(satellite);

    // 7. 3D Elevated Optical Beacon Spires + Signal Rings for the 6 Scientific Hubs
    const markerGroup = new THREE.Group();
    globeGroup.add(markerGroup);
    markerMeshesRef.current = [];
    const pulseRings: Array<{ mesh: THREE.Mesh; phase: number }> = [];
    const beaconPrisms: Array<{ mesh: THREE.Mesh; phase: number }> = [];
    const spotPositions: THREE.Vector3[] = [];

    KNOWLEDGE_HOTSPOTS.forEach((spot, idx) => {
      const surfacePos = latLonToVector3(spot.lat, spot.lon, 1.005);
      const outwardDir = surfacePos.clone().normalize();
      spotPositions.push(surfacePos.clone());

      const beaconGroup = new THREE.Group();
      beaconGroup.position.copy(surfacePos);
      beaconGroup.quaternion.setFromUnitVectors(_globeUp, outwardDir);

      // Metallic collar base on Earth surface
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.016, 14), brassRingMat);
      collar.position.y = 0.006;
      beaconGroup.add(collar);

      // Glowing optical pillar
      const pillarMat = new THREE.MeshPhysicalMaterial({
        color: spot.color,
        emissive: new THREE.Color(spot.color),
        emissiveIntensity: 0.72,
        roughness: 0.16,
        clearcoat: 0.9,
      });
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.016, 0.068, 10), pillarMat);
      pillar.position.y = 0.044;
      beaconGroup.add(pillar);

      // Floating diamond crystal prism tip
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), pillarMat);
      prism.position.y = 0.095;
      beaconGroup.add(prism);
      beaconPrisms.push({ mesh: prism, phase: idx * 0.9 });

      // Generous invisible/transparent raycast hit sphere around the spire
      const hitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 10, 10),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
      );
      hitMesh.position.y = 0.055;
      beaconGroup.add(hitMesh);

      markerGroup.add(beaconGroup);
      markerMeshesRef.current.push({ obj: beaconGroup, spot });

      // Tangential expanding telemetry ring on surface
      const ringGeo = new THREE.RingGeometry(0.042, 0.056, 26);
      const ringMat = new THREE.MeshBasicMaterial({
        color: spot.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.76,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.012;
      beaconGroup.add(ringMesh);
      pulseRings.push({ mesh: ringMesh, phase: idx * 1.1 });
    });

    // 8. 3D Great-Circle Geodesic Knowledge Arcs + Traveling Data Pulses
    const arcPairs: Array<[number, number]> = [
      [0, 1],
      [0, 2],
      [0, 5],
      [1, 3],
      [2, 4],
      [4, 5],
      [3, 2],
    ];
    const arcPulses: Array<{ curve: THREE.CatmullRomCurve3; orb: THREE.Mesh; speed: number; phase: number }> = [];
    const glowTex = createGlowSpriteTexture();
    const arcMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.42,
    });
    const pulseOrbGeo = new THREE.SphereGeometry(0.018, 10, 10);

    arcPairs.forEach(([aIdx, bIdx], idx) => {
      const pA = spotPositions[aIdx];
      const pB = spotPositions[bIdx];
      if (!pA || !pB) return;

      const chordDist = pA.distanceTo(pB);
      const arcApex = 1.04 + chordDist * 0.16;
      const pts: THREE.Vector3[] = [];
      const steps = 18;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const slerpDir = pA.clone().lerp(pB, t).normalize();
        const elev = 1.02 + Math.sin(t * Math.PI) * (arcApex - 1.02);
        pts.push(slerpDir.multiplyScalar(elev));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const arcTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.0055, 6, false), arcMat);
      globeGroup.add(arcTube);

      const orbMat = new THREE.MeshBasicMaterial({ color: KNOWLEDGE_HOTSPOTS[aIdx].color });
      const orb = new THREE.Mesh(pulseOrbGeo, orbMat);
      globeGroup.add(orb);
      arcPulses.push({ curve, orb, speed: 0.24 + (idx % 3) * 0.06, phase: (idx * 0.21) % 1 });
    });

    // Subtle ambient star halo sprites around the globe
    const ambientGlow = new THREE.Points(
      new THREE.BufferGeometry().setAttribute(
        'position',
        new THREE.BufferAttribute(
          new Float32Array(
            Array.from({ length: 180 * 3 }, (_, i) => {
              const axis = i % 3;
              const k = Math.floor(i / 3);
              const th = k * 2.39996;
              const ph = Math.acos(1 - (2 * (k + 0.5)) / 180);
              const r = 1.48 + (k % 5) * 0.14;
              if (axis === 0) return r * Math.sin(ph) * Math.cos(th);
              if (axis === 1) return r * Math.cos(ph);
              return r * Math.sin(ph) * Math.sin(th);
            })
          ),
          3
        )
      ),
      new THREE.PointsMaterial({
        size: 0.045,
        map: glowTex,
        color: '#60A5FA',
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    );
    globeGroup.add(ambientGlow);

    const clock = new THREE.Clock();
    let timerId = 0;
    let timerIsTimeout = false;
    let disposed = false;

    const animate = () => {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();

      if (globeGroupRef.current) {
        if (spinTargetAngleRef.current !== null) {
          const diff = spinTargetAngleRef.current - globeGroupRef.current.rotation.y;
          if (Math.abs(diff) > 0.04) {
            globeGroupRef.current.rotation.y += diff * 0.08;
          } else {
            spinTargetAngleRef.current = null;
            setIsSpinningFast(false);
          }
        } else if (!isDraggingRef.current) {
          globeGroupRef.current.rotation.y += 0.0022;
          globeGroupRef.current.rotation.x += (0.22 - globeGroupRef.current.rotation.x) * 0.03;
        }

        if (cloudsRef.current) {
          cloudsRef.current.rotation.y += 0.00055;
        }
        orbitRingA.rotation.z += 0.003;
        orbitRingB.rotation.z -= 0.0024;
        satPivot.rotation.z += 0.009;
      }

      for (const pr of pulseRings) {
        const s = 1 + 0.35 * Math.sin(elapsed * 2.8 + pr.phase);
        pr.mesh.scale.setScalar(s);
      }
      for (const bp of beaconPrisms) {
        bp.mesh.rotation.y = elapsed * 1.4 + bp.phase;
        bp.mesh.position.y = 0.095 + Math.sin(elapsed * 2.4 + bp.phase) * 0.008;
      }
      for (const ap of arcPulses) {
        const t = (elapsed * ap.speed + ap.phase) % 1;
        ap.curve.getPointAt(t, _tmpVec);
        ap.orb.position.copy(_tmpVec);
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

  const raycastHotspot = (clientX: number, clientY: number): Hotspot | null => {
    const container = containerRef.current;
    const camera = cameraRef.current;
    if (!container || !camera) return null;

    const rect = container.getBoundingClientRect();
    _rayMouse.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );

    _raycaster.setFromCamera(_rayMouse, camera);

    const roots = markerMeshesRef.current.map((item) => item.obj);
    const hits = _raycaster.intersectObjects(roots, true);
    if (hits.length > 0) {
      let cur: THREE.Object3D | null = hits[0].object;
      while (cur) {
        const matched = markerMeshesRef.current.find((item) => item.obj === cur);
        if (matched) return matched.spot;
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
    if (!isDraggingRef.current || !globeGroupRef.current) return;

    const deltaX = e.clientX - previousMousePositionRef.current.x;
    const deltaY = e.clientY - previousMousePositionRef.current.y;

    globeGroupRef.current.rotation.y += deltaX * 0.008;
    globeGroupRef.current.rotation.x = Math.max(
      -0.6,
      Math.min(0.6, globeGroupRef.current.rotation.x + deltaY * 0.006)
    );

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
      const hit = raycastHotspot(e.clientX, e.clientY);
      if (hit) {
        setActiveHotspot(hit);
      }
    }
  };

  const handleSpinClick = () => {
    if (globeGroupRef.current && spinTargetAngleRef.current === null) {
      setIsSpinningFast(true);
      spinTargetAngleRef.current = globeGroupRef.current.rotation.y + Math.PI * 2;
    }
  };

  return (
    <div className={`w-full flex flex-col select-none ${className}`}>
      {/* Interactive 3D Viewport */}
      <div
        className="relative w-full h-[340px] sm:h-[360px] rounded-lg overflow-hidden border border-[#E2E8F0] dark:border-[#283852] bg-[#F8FAFC] dark:bg-[#0B1220] cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        title={tr(
          'Перетаскивайте для вращения глобуса или нажмите на маркер науки',
          'Бөмбөрцгийг чирж эргүүлэх эсвэл шинжлэх ухааны тэмдэгт дээр дарна уу',
          'Drag to rotate the globe or click a science beacon'
        )}
      >
        <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between pointer-events-auto z-10">
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#475569] dark:text-[#CBD5E1]">
            {tr('3D Глобус науки · Lat/Lon', 'Шинжлэх ухааны 3D бөмбөрцөг · Lat/Lon', '3D Science Globe · Lat/Lon')}
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleSpinClick();
            }}
            className="px-2.5 py-1 rounded-md bg-white hover:bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0] dark:bg-[#101827] dark:hover:bg-[#182438] dark:text-[#F1F5F9] dark:border-white/15 text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <RotateCw className={`w-3 h-3 ${isSpinningFast ? 'animate-spin' : ''}`} />
            <span>360°</span>
          </button>
        </div>

        <div ref={containerRef} className="w-full h-full" />

        {(!isWebGlSupported || contextLost) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#F8FAFC] dark:bg-[#101827] text-[#0F172A] dark:text-[#F1F5F9]">
            <GlobeIcon className="w-12 h-12 text-[#2563EB] mb-3" />
            <p className="text-sm font-editorial font-semibold">
              {tr('Глобальный атлас науки', 'Шинжлэх ухааны дэлхийн атлас', 'Global Science Atlas')}
            </p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
              {tr('6 фундаментальных центров открытий', 'Нээлтийн 6 суурь төв', '6 fundamental centers of discovery')}
            </p>
          </div>
        )}

        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] text-[#475569] dark:text-[#CBD5E1] pointer-events-none z-10">
          <span className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>
              {tr(
                'Тяните мышью или нажмите на точку',
                'Хулганаар чирэх эсвэл цэг дээр дарна уу',
                'Drag or click a beacon'
              )}
            </span>
          </span>
          <span className="font-mono">Three.js WebGL</span>
        </div>
      </div>

      {/* Compact Hotspot Selector Strip */}
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {KNOWLEDGE_HOTSPOTS.map((spot) => {
          const isSelected = activeHotspot.id === spot.id;
          return (
            <button
              key={spot.id}
              onClick={() => setActiveHotspot(spot)}
              className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#2563EB]/10 border-[#2563EB] text-[#0F172A] dark:text-[#F1F5F9]'
                  : 'bg-[#FFFFFF] dark:bg-[#182438] border-[#E2E8F0] dark:border-[#283852] text-[#475569] dark:text-[#94A3B8] hover:border-[#2563EB]/50'
              }`}
            >
              <div className="text-[11px] font-semibold truncate">
                {getDiscoveryCategoryLabel(spot.category, lang)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Hotspot Detail Line */}
      <div className="mt-2.5 p-3 rounded-lg bg-[#FFFFFF] dark:bg-[#182438] border border-[#E2E8F0] dark:border-[#283852] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
            {tr(activeHotspot.name, activeHotspot.nameMn, activeHotspot.nameEn)}
          </div>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
            {tr(activeHotspot.description, activeHotspot.descriptionMn, activeHotspot.descriptionEn)}
          </p>
        </div>
        <button
          onClick={() => {
            if (onSelectCategory) onSelectCategory(activeHotspot.category);
            else if (onExploreKnowledge) onExploreKnowledge();
          }}
          className="px-3 py-1.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-semibold shrink-0 flex items-center gap-1 cursor-pointer transition-colors"
        >
          <span>{tr('Открыть', 'Нээх', 'Open')}</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
