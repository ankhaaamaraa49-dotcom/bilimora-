import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Sparkles, Compass, RotateCw, ArrowRight } from 'lucide-react';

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

    const width = container.clientWidth || 440;
    const height = container.clientHeight || 390;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 4.15);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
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

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const celestialGroup = new THREE.Group();
    scene.add(celestialGroup);
    celestialGroupRef.current = celestialGroup;

    // 1,600 Starfield
    const starCount = 1600;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const colorPalette = [
      new THREE.Color(0xf4f1ea),
      new THREE.Color(0x38bdf8),
      new THREE.Color(0x93c5fd),
      new THREE.Color(0xfef08a),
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
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    celestialGroup.add(new THREE.Points(starGeometry, starMaterial));

    // Orbital Astrolabe Rings
    [1.48, 1.78, 2.08].forEach((rad, idx) => {
      const ringGeo = new THREE.RingGeometry(rad - 0.004, rad + 0.004, 72);
      const ringMat = new THREE.MeshBasicMaterial({
        color: idx === 0 ? 0x3b82f6 : 0x64748b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.28 - idx * 0.06,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2 + idx * 0.35;
      ringMesh.rotation.y = idx * 0.45;
      celestialGroup.add(ringMesh);
    });

    // Constellation Lines
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
    });
    const linePoints = CELESTIAL_STARS.map((s) => new THREE.Vector3(s.x, s.y, s.z));
    linePoints.push(new THREE.Vector3(CELESTIAL_STARS[0].x, CELESTIAL_STARS[0].y, CELESTIAL_STARS[0].z));
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
    celestialGroup.add(new THREE.Line(lineGeo, lineMat));

    // Interactive Star Nodes
    starMeshesRef.current = [];
    CELESTIAL_STARS.forEach((s) => {
      const starGeo = new THREE.SphereGeometry(0.065, 16, 16);
      const starMat = new THREE.MeshBasicMaterial({ color: s.color });
      const starMesh = new THREE.Mesh(starGeo, starMat);
      starMesh.position.set(s.x, s.y, s.z);
      celestialGroup.add(starMesh);
      starMeshesRef.current.push({ mesh: starMesh, star: s });

      const haloGeo = new THREE.RingGeometry(0.085, 0.125, 24);
      const haloMat = new THREE.MeshBasicMaterial({
        color: s.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
      });
      const haloMesh = new THREE.Mesh(haloGeo, haloMat);
      haloMesh.position.set(s.x, s.y, s.z);
      haloMesh.lookAt(new THREE.Vector3(0, 0, 0));
      celestialGroup.add(haloMesh);
    });

    // Core
    const coreGeo = new THREE.SphereGeometry(0.15, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xf4f1ea, transparent: true, opacity: 0.9 });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    celestialGroup.add(coreMesh);

    let animationFrameId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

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

        const time = clock.getElapsedTime();
        coreMesh.scale.setScalar(1 + Math.sin(time * 2.2) * 0.06);
      }

      renderer.render(scene, camera);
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
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
      starGeometry.dispose();
      starMaterial.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
    };
  }, []);

  const raycastStar = (clientX: number, clientY: number): ConstellationStar | null => {
    const container = containerRef.current;
    const camera = cameraRef.current;
    if (!container || !camera) return null;

    const rect = container.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);
    const meshes = starMeshesRef.current.map((s) => s.mesh);
    const hits = raycaster.intersectObjects(meshes, false);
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
        className="relative w-full h-[340px] sm:h-[360px] rounded-lg overflow-hidden border border-[#D8E0EB] dark:border-[#283852] bg-[#0B1220] cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        title="Интерактивная звёздная карта открытий"
      >
        <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between pointer-events-auto z-10">
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#CBD5E1]">
            Звёздная карта · 1 600 звёзд
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleSpinClick();
            }}
            className="px-2.5 py-1 rounded-md bg-[#101827]/75 hover:bg-[#182438] text-[#F1F5F9] border border-white/15 text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCw className={`w-3 h-3 ${isSpinningFast ? 'animate-spin' : ''}`} />
            <span>Орбита</span>
          </button>
        </div>

        <div ref={containerRef} className="w-full h-full" />

        {contextLost && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#101827] text-[#F1F5F9]">
            <Sparkles className="w-10 h-10 text-[#5B8DEF] mb-2" />
            <p className="text-sm font-editorial">Созвездие фундаментальной науки</p>
          </div>
        )}

        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] text-[#CBD5E1] pointer-events-none z-10">
          <span className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#5B8DEF]" />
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
                  ? 'bg-[#5B8DEF]/12 border-[#5B8DEF] text-[#0F172A] dark:text-[#F1F5F9]'
                  : 'bg-[#FFFFFF] dark:bg-[#182438] border-[#D8E0EB] dark:border-[#283852] text-[#475569] dark:text-[#94A3B8] hover:border-[#5B8DEF]/50'
              }`}
            >
              <div className="text-[11px] font-semibold truncate">{star.who.split(',')[0]}</div>
            </button>
          );
        })}
      </div>

      {/* Active Star Details */}
      <div className="mt-2.5 p-3 rounded-lg bg-[#FFFFFF] dark:bg-[#182438] border border-[#D8E0EB] dark:border-[#283852] flex items-center justify-between gap-3">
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
          className="px-3 py-1.5 rounded-md bg-[#5B8DEF] hover:bg-[#4A7DE0] text-white text-[11px] font-semibold shrink-0 flex items-center gap-1 cursor-pointer transition-colors"
        >
          <span>Каталог</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
