import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Sparkles, Compass, RotateCw, ArrowRight } from 'lucide-react';
import {
  detectSoftwareWebGL,
  disposeObjectTree,
  scheduleNextLoopFrame,
} from './shiva/three/shiva3dShared.ts';

interface ConstellationStar {
  id: string;
  name: string;
  discovery: string;
  who: string;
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
    discovery: 'Закон всемирного тяготения',
    who: 'Исаак Ньютон',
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
    discovery: 'Общая теория относительности',
    who: 'Альберт Эйнштейн',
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
    discovery: 'Квант действия и формула Планка',
    who: 'Макс Планк',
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
    discovery: 'Двойная спираль ДНК',
    who: 'Уотсон, Крик, Франклин',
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
    discovery: 'Машина Тьюринга',
    who: 'Алан Тьюринг',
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
    discovery: 'Периодический закон элементов',
    who: 'Дмитрий Менделеев',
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
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeStar, setActiveStar] = useState<ConstellationStar>(CELESTIAL_STARS[0]);
  const [isSpinningFast, setIsSpinningFast] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const celestialGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const starMeshesRef = useRef<Array<{ mesh: THREE.Mesh; star: ConstellationStar }>>([]);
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
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 4.15);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
    scene.add(ambientLight);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(3, 4, 5);
    scene.add(keyLight);

    const celestialGroup = new THREE.Group();
    scene.add(celestialGroup);
    celestialGroupRef.current = celestialGroup;

    // 1,600 Starfield
    const starCount = 1600;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const colorPalette = [
      new THREE.Color(0x0f172a),
      new THREE.Color(0x2563eb),
      new THREE.Color(0x0284c7),
      new THREE.Color(0xd97706),
    ];

    for (let i = 0; i < starCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = 2.1 + Math.random() * 2.8;

      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = r * Math.cos(phi);

      const c = colorPalette[i % colorPalette.length];
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }

    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMaterial = new THREE.PointsMaterial({
      size: 0.036,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.NormalBlending,
    });
    celestialGroup.add(new THREE.Points(starGeometry, starMaterial));

    // Armillary Torus Rings
    const armillaryRings: THREE.Mesh[] = [];
    [1.48, 1.78, 2.08].forEach((rad, idx) => {
      const ringGeo = new THREE.TorusGeometry(rad, 0.008, 8, 84);
      const ringMat = new THREE.MeshBasicMaterial({
        color: idx === 0 ? 0x2563eb : 0x64748b,
        transparent: true,
        opacity: 0.34 - idx * 0.06,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2 + idx * 0.35;
      ringMesh.rotation.y = idx * 0.45;
      celestialGroup.add(ringMesh);
      armillaryRings.push(ringMesh);
    });

    // Smooth Constellation Spline Tube
    const splinePoints = CELESTIAL_STARS.map((s) => new THREE.Vector3(s.x, s.y, s.z));
    const constellationCurve = new THREE.CatmullRomCurve3(splinePoints, true);
    const tubeGeo = new THREE.TubeGeometry(constellationCurve, 72, 0.011, 8, true);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.45,
    });
    celestialGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

    // Interactive Star Nodes + Pulsing Halos
    starMeshesRef.current = [];
    const starHalos: Array<{ mesh: THREE.Mesh; phase: number }> = [];
    CELESTIAL_STARS.forEach((s, idx) => {
      const starGeo = new THREE.OctahedronGeometry(0.078, 1);
      const starMat = new THREE.MeshStandardMaterial({
        color: s.color,
        emissive: new THREE.Color(s.color),
        emissiveIntensity: 0.7,
        roughness: 0.2,
      });
      const starMesh = new THREE.Mesh(starGeo, starMat);
      starMesh.position.set(s.x, s.y, s.z);
      celestialGroup.add(starMesh);
      starMeshesRef.current.push({ mesh: starMesh, star: s });

      const haloGeo = new THREE.RingGeometry(0.095, 0.132, 24);
      const haloMat = new THREE.MeshBasicMaterial({
        color: s.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
        blending: THREE.NormalBlending,
      });
      const haloMesh = new THREE.Mesh(haloGeo, haloMat);
      haloMesh.position.set(s.x, s.y, s.z);
      haloMesh.lookAt(_originVec);
      celestialGroup.add(haloMesh);
      starHalos.push({ mesh: haloMesh, phase: idx * 0.9 });
    });

    // Faceted Core Crystal + Equatorial Gyro Ring
    const coreGeo = new THREE.IcosahedronGeometry(0.16, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.5,
      roughness: 0.2,
      metalness: 0.4,
      transparent: true,
      opacity: 0.92,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    celestialGroup.add(coreMesh);

    const coreRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.01, 10, 36),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 })
    );
    coreRing.rotation.x = Math.PI / 3;
    celestialGroup.add(coreRing);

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
          celestialGroupRef.current.rotation.x += 0.0004;
        }

        coreMesh.scale.setScalar(1 + Math.sin(time * 2.2) * 0.06);
        coreMesh.rotation.y += 0.01;
        coreRing.rotation.z -= 0.014;
        armillaryRings[0].rotation.z += 0.0025;
        armillaryRings[1].rotation.z -= 0.002;
        armillaryRings[2].rotation.x += 0.0015;
      }

      for (const h of starHalos) {
        h.mesh.scale.setScalar(1 + Math.sin(time * 2.6 + h.phase) * 0.16);
      }

      renderer.render(scene, camera);

      scheduleNextLoopFrame(renderer, isSoftwareGl, animate, (id, isT) => {
        timerId = id;
        timerIsTimeout = isT;
      });
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;
      if (!newWidth || !newHeight) return;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      if (timerIsTimeout) window.clearTimeout(timerId);
      else cancelAnimationFrame(timerId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      disposeObjectTree(scene);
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
    const meshes = starMeshesRef.current.map((s) => s.mesh);
    const hits = _starRaycaster.intersectObjects(meshes, false);
    if (hits.length > 0) {
      const hitMesh = hits[0].object as THREE.Mesh;
      const found = starMeshesRef.current.find((s) => s.mesh === hitMesh);
      return found ? found.star : null;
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
        title="Интерактивная звёздная карта открытий"
      >
        <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between pointer-events-auto z-10">
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#475569] dark:text-[#CBD5E1]">
            Звёздная карта · 1 600 звёзд
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleSpinClick();
            }}
            className="px-2.5 py-1 rounded-md bg-white hover:bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0] dark:bg-[#101827] dark:hover:bg-[#182438] dark:text-[#F1F5F9] dark:border-white/15 text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <RotateCw className={`w-3 h-3 ${isSpinningFast ? 'animate-spin' : ''}`} />
            <span>Орбита</span>
          </button>
        </div>

        <div ref={containerRef} className="w-full h-full" />

        {contextLost && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#F8FAFC] dark:bg-[#101827] text-[#0F172A] dark:text-[#F1F5F9]">
            <Sparkles className="w-10 h-10 text-[#2563EB] mb-2" />
            <p className="text-sm font-editorial">Созвездие фундаментальной науки</p>
          </div>
        )}

        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] text-[#475569] dark:text-[#CBD5E1] pointer-events-none z-10">
          <span className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Выберите звезду созвездия</span>
          </span>
          <span className="font-mono">700+ открытий</span>
        </div>
      </div>

      {/* Star Selection Row */}
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {CELESTIAL_STARS.map((star) => {
          const isSelected = activeStar.id === star.id;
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
              <div className="text-[11px] font-semibold truncate">{star.who.split(',')[0]}</div>
            </button>
          );
        })}
      </div>

      {/* Active Star Details */}
      <div className="mt-2.5 p-3 rounded-lg bg-[#FFFFFF] dark:bg-[#182438] border border-[#E2E8F0] dark:border-[#283852] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
            {activeStar.discovery} <span className="font-mono text-[#64748B] dark:text-[#94A3B8]">· {activeStar.year}</span>
          </div>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
            {activeStar.who} · {activeStar.category}
          </p>
        </div>
        <button
          onClick={() => {
            if (onSelectCategory) onSelectCategory(activeStar.category);
            else if (onExploreKnowledge) onExploreKnowledge();
          }}
          className="px-3 py-1.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-semibold shrink-0 flex items-center gap-1 cursor-pointer transition-colors"
        >
          <span>Каталог</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
