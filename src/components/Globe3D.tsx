import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Compass, RotateCw, Globe as GlobeIcon, ArrowRight } from 'lucide-react';

interface Hotspot {
  id: string;
  name: string;
  category: string;
  lat: number;
  lon: number;
  description: string;
  color: string;
}

const KNOWLEDGE_HOTSPOTS: Hotspot[] = [
  {
    id: 'physics',
    name: 'Фундаментальная физика',
    category: 'Физика',
    lat: 52,
    lon: 13,
    description: 'Квантовая механика, теория относительности и оптика',
    color: '#38bdf8',
  },
  {
    id: 'astronomy',
    name: 'Астрономия и космос',
    category: 'Астрономия',
    lat: 38,
    lon: -77,
    description: 'Орбиты планет, телескопы и эволюция Вселенной',
    color: '#60a5fa',
  },
  {
    id: 'history',
    name: 'История цивилизаций',
    category: 'История',
    lat: 37,
    lon: 23,
    description: 'Античность, эпоха Просвещения и научные революции',
    color: '#f59e0b',
  },
  {
    id: 'biology',
    name: 'Биосфера и генетика',
    category: 'Биология',
    lat: -3,
    lon: -60,
    description: 'ДНК, эволюция Дарвина и клеточная биохимия',
    color: '#34d399',
  },
  {
    id: 'tech',
    name: 'Алгоритмы и ИИ',
    category: 'Информатика',
    lat: 35,
    lon: 139,
    description: 'Вычислимость Тьюринга, микропроцессоры и криптография',
    color: '#a78bfa',
  },
  {
    id: 'chemistry',
    name: 'Химия и элементы',
    category: 'Химия',
    lat: 59,
    lon: 30,
    description: 'Периодический закон Менделеева и строение вещества',
    color: '#f472b6',
  },
];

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
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeHotspot, setActiveHotspot] = useState<Hotspot>(KNOWLEDGE_HOTSPOTS[0]);
  const [isSpinningFast, setIsSpinningFast] = useState(false);
  const [isWebGlSupported, setIsWebGlSupported] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const globeGroupRef = useRef<THREE.Group | null>(null);
  const cloudsRef = useRef<THREE.Mesh | null>(null);
  const markerMeshesRef = useRef<Array<{ mesh: THREE.Mesh; spot: Hotspot }>>([]);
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

  const createEarthTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    const oceanGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    oceanGrad.addColorStop(0, '#071326');
    oceanGrad.addColorStop(0.5, '#0d264d');
    oceanGrad.addColorStop(1, '#071326');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(147, 197, 253, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    const drawContinent = (points: [number, number][], fill: string, stroke: string) => {
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      points.forEach(([px, py], idx) => {
        const x = (px / 360) * canvas.width;
        const y = (py / 180) * canvas.height;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    drawContinent(
      [
        [170, 40], [190, 30], [210, 35], [230, 45], [250, 40], [260, 55],
        [240, 65], [200, 70], [170, 65], [150, 60], [140, 50], [150, 40],
      ],
      '#1a365d',
      'rgba(96, 165, 250, 0.45)'
    );
    drawContinent(
      [[160, 45], [175, 45], [185, 50], [180, 60], [165, 62], [150, 55]],
      '#1f4273',
      'rgba(96, 165, 250, 0.6)'
    );
    drawContinent(
      [[160, 70], [180, 70], [195, 85], [190, 115], [175, 130], [165, 110], [150, 85]],
      '#223d5a',
      'rgba(245, 158, 11, 0.4)'
    );
    drawContinent(
      [[60, 30], [90, 30], [110, 45], [105, 65], [85, 75], [60, 60], [50, 45]],
      '#1a365d',
      'rgba(96, 165, 250, 0.45)'
    );
    drawContinent(
      [[85, 85], [105, 95], [115, 110], [100, 145], [85, 140], [80, 110]],
      '#18434a',
      'rgba(52, 211, 153, 0.5)'
    );
    drawContinent(
      [[270, 105], [300, 105], [305, 125], [285, 135], [265, 120]],
      '#233f54',
      'rgba(245, 158, 11, 0.4)'
    );

    ctx.fillStyle = 'rgba(244, 241, 234, 0.65)';
    ctx.fillRect(0, 0, canvas.width, 32);
    ctx.fillRect(0, canvas.height - 42, canvas.width, 42);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };

  const createCloudsTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    for (let i = 0; i < 36; i++) {
      const cx = (i * 29) % canvas.width;
      const cy = 110 + Math.sin(i * 0.5) * 160 + (i % 5) * 18;
      const r = 24 + (i % 6) * 12;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.8, r * 0.55, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
    if (!gl) {
      setIsWebGlSupported(false);
      return;
    }

    const width = container.clientWidth || 440;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.35, 3.35);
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

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xf8fafc, 2.1);
    sunLight.position.set(5, 3, 4);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x3b82f6, 1.3);
    rimLight.position.set(-4, -2, -2);
    scene.add(rimLight);

    const globeGroup = new THREE.Group();
    globeGroup.rotation.x = 0.22;
    scene.add(globeGroup);
    globeGroupRef.current = globeGroup;

    const earthGeometry = new THREE.SphereGeometry(1.0, 64, 64);
    const earthTexture = createEarthTexture();
    const earthMaterial = new THREE.MeshStandardMaterial({
      map: earthTexture,
      roughness: 0.65,
      metalness: 0.08,
      emissive: new THREE.Color(0x091933),
      emissiveIntensity: 0.25,
    });
    const earthMesh = new THREE.Mesh(earthGeometry, earthMaterial);
    globeGroup.add(earthMesh);

    const cloudsGeometry = new THREE.SphereGeometry(1.016, 48, 48);
    const cloudsTexture = createCloudsTexture();
    const cloudsMaterial = new THREE.MeshStandardMaterial({
      map: cloudsTexture,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
    });
    const cloudsMesh = new THREE.Mesh(cloudsGeometry, cloudsMaterial);
    globeGroup.add(cloudsMesh);
    cloudsRef.current = cloudsMesh;

    const atmosphereGeometry = new THREE.SphereGeometry(1.075, 48, 48);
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
          float intensity = pow(0.68 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.2);
          gl_FragColor = vec4(0.23, 0.51, 0.96, 1.0) * intensity * 0.85;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
    });
    const atmosphereMesh = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
    globeGroup.add(atmosphereMesh);

    const markerGroup = new THREE.Group();
    globeGroup.add(markerGroup);
    markerMeshesRef.current = [];

    KNOWLEDGE_HOTSPOTS.forEach((spot) => {
      const pos = latLonToVector3(spot.lat, spot.lon, 1.028);

      const pointGeo = new THREE.SphereGeometry(0.032, 16, 16);
      const pointMat = new THREE.MeshBasicMaterial({ color: spot.color });
      const pointMesh = new THREE.Mesh(pointGeo, pointMat);
      pointMesh.position.copy(pos);
      markerGroup.add(pointMesh);
      markerMeshesRef.current.push({ mesh: pointMesh, spot });

      const ringGeo = new THREE.RingGeometry(0.04, 0.056, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: spot.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.copy(pos);
      ringMesh.lookAt(new THREE.Vector3(0, 0, 0));
      markerGroup.add(ringMesh);
    });

    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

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
          globeGroupRef.current.rotation.y += 0.002;
          globeGroupRef.current.rotation.x += (0.22 - globeGroupRef.current.rotation.x) * 0.03;
        }

        if (cloudsRef.current) {
          cloudsRef.current.rotation.y += 0.0005;
        }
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
      earthGeometry.dispose();
      earthMaterial.dispose();
      earthTexture.dispose();
      cloudsGeometry.dispose();
      cloudsMaterial.dispose();
      cloudsTexture.dispose();
      atmosphereGeometry.dispose();
      atmosphereMaterial.dispose();
    };
  }, []);

  const raycastHotspot = (clientX: number, clientY: number): Hotspot | null => {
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

    const meshes = markerMeshesRef.current.map((item) => item.mesh);
    const hits = raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) {
      const hitMesh = hits[0].object as THREE.Mesh;
      const matched = markerMeshesRef.current.find((item) => item.mesh === hitMesh);
      return matched ? matched.spot : null;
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
        className="relative w-full h-[340px] sm:h-[360px] rounded-lg overflow-hidden border border-[#D8E0EB] dark:border-[#283852] bg-[#0B1220] cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        title="Перетаскивайте для вращения глобуса или нажмите на маркер науки"
      >
        <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between pointer-events-auto z-10">
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#CBD5E1]">
            3D Глобус науки · Lat/Lon
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleSpinClick();
            }}
            className="px-2.5 py-1 rounded-md bg-[#101827]/75 hover:bg-[#182438] text-[#F1F5F9] border border-white/15 text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCw className={`w-3 h-3 ${isSpinningFast ? 'animate-spin' : ''}`} />
            <span>360°</span>
          </button>
        </div>

        <div ref={containerRef} className="w-full h-full" />

        {(!isWebGlSupported || contextLost) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#101827] text-[#F1F5F9]">
            <GlobeIcon className="w-12 h-12 text-[#5B8DEF] mb-3" />
            <p className="text-sm font-editorial font-semibold">Глобальный атлас науки</p>
            <p className="text-xs text-[#94A3B8] mt-1">
              6 фундаментальных центров открытий
            </p>
          </div>
        )}

        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] text-[#CBD5E1] pointer-events-none z-10">
          <span className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#5B8DEF]" />
            <span>Тяните мышью или нажмите на точку</span>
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
                  ? 'bg-[#5B8DEF]/12 border-[#5B8DEF] text-[#0F172A] dark:text-[#F1F5F9]'
                  : 'bg-[#FFFFFF] dark:bg-[#182438] border-[#D8E0EB] dark:border-[#283852] text-[#475569] dark:text-[#94A3B8] hover:border-[#5B8DEF]/50'
              }`}
            >
              <div className="text-[11px] font-semibold truncate">{spot.category}</div>
            </button>
          );
        })}
      </div>

      {/* Active Hotspot Detail Line */}
      <div className="mt-2.5 p-3 rounded-lg bg-[#FFFFFF] dark:bg-[#182438] border border-[#D8E0EB] dark:border-[#283852] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
            {activeHotspot.name}
          </div>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
            {activeHotspot.description}
          </p>
        </div>
        <button
          onClick={() => {
            if (onSelectCategory) onSelectCategory(activeHotspot.category);
            else if (onExploreKnowledge) onExploreKnowledge();
          }}
          className="px-3 py-1.5 rounded-md bg-[#5B8DEF] hover:bg-[#4A7DE0] text-white text-[11px] font-semibold shrink-0 flex items-center gap-1 cursor-pointer transition-colors"
        >
          <span>Открыть</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
