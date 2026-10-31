import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Compass, Sparkles, RotateCw, Globe as GlobeIcon, ArrowRight, Layers } from 'lucide-react';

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
    name: 'Космос и астрономия',
    category: 'Астрономия',
    lat: 38,
    lon: -77,
    description: 'Орбиты планет, телескопы и эволюция Вселенной',
    color: '#818cf8',
  },
  {
    id: 'history',
    name: 'История и цивилизации',
    category: 'История',
    lat: 37,
    lon: 23,
    description: 'Античность, эпоха Просвещения и научные революции',
    color: '#f59e0b',
  },
  {
    id: 'biology',
    name: 'Биосфера и экология',
    category: 'Биология',
    lat: -3,
    lon: -60,
    description: 'Генетика, эволюция Дарвина и клеточная биохимия',
    color: '#34d399',
  },
  {
    id: 'tech',
    name: 'Информатика и алгоритмы',
    category: 'Информатика',
    lat: 35,
    lon: 139,
    description: 'Микропроцессоры, искусственный интеллект и криптография',
    color: '#a855f7',
  },
  {
    id: 'chemistry',
    name: 'Химия и элементы',
    category: 'Химия',
    lat: 59,
    lon: 30,
    description: 'Периодический закон Менделеева и структура вещества',
    color: '#ec4899',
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
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);
  const [isSpinningFast, setIsSpinningFast] = useState(false);
  const [isWebGlSupported, setIsWebGlSupported] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  // References for animation and interaction
  const sceneRef = useRef<THREE.Scene | null>(null);
  const globeGroupRef = useRef<THREE.Group | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const atmosphereRef = useRef<THREE.Mesh | null>(null);
  const cloudsRef = useRef<THREE.Mesh | null>(null);

  const rotationVelocityRef = useRef({ x: 0, y: 0.0022 });
  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });
  const spinTargetAngleRef = useRef<number | null>(null);

  // Helper to convert Lat/Lon to 3D Cartesian coordinates
  const latLonToVector3 = (lat: number, lon: number, radius: number): THREE.Vector3 => {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);
    const x = -(radius * Math.sin(phi) * Math.cos(theta));
    const z = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);
    return new THREE.Vector3(x, y, z);
  };

  // Generate realistic procedural Earth Texture on HTML5 Canvas
  const createEarthTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    // 1. Deep Ocean Gradient
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    oceanGrad.addColorStop(0, '#041026');
    oceanGrad.addColorStop(0.3, '#071e3d');
    oceanGrad.addColorStop(0.5, '#0b2a59');
    oceanGrad.addColorStop(0.7, '#071e3d');
    oceanGrad.addColorStop(1, '#041026');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. Subtle Coordinate Graticule (lat/lon lines for scientific feel)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.07)';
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

    // 3. Procedural Continents (EurAsia, Africa, Americas, Australia, Antarctica)
    ctx.fillStyle = '#1e3a5f'; // Land base
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;

    const drawContinent = (points: [number, number][], fill: string, stroke: string) => {
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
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

    // Eurasia
    drawContinent(
      [
        [170, 40], [190, 30], [210, 35], [230, 45], [250, 40], [260, 55],
        [240, 65], [200, 70], [170, 65], [150, 60], [140, 50], [150, 40],
      ],
      '#152e4d',
      'rgba(56, 189, 248, 0.4)'
    );

    // Europe & Central Asia
    drawContinent(
      [
        [160, 45], [175, 45], [185, 50], [180, 60], [165, 62], [150, 55],
      ],
      '#1a3d66',
      'rgba(56, 189, 248, 0.6)'
    );

    // Africa
    drawContinent(
      [
        [160, 70], [180, 70], [195, 85], [190, 115], [175, 130], [165, 110], [150, 85],
      ],
      '#1e3b5c',
      'rgba(245, 158, 11, 0.4)'
    );

    // North America
    drawContinent(
      [
        [60, 30], [90, 30], [110, 45], [105, 65], [85, 75], [60, 60], [50, 45],
      ],
      '#173457',
      'rgba(56, 189, 248, 0.45)'
    );

    // South America
    drawContinent(
      [
        [85, 85], [105, 95], [115, 110], [100, 145], [85, 140], [80, 110],
      ],
      '#164047',
      'rgba(52, 211, 153, 0.5)'
    );

    // Australia
    drawContinent(
      [
        [270, 105], [300, 105], [305, 125], [285, 135], [265, 120],
      ],
      '#233f54',
      'rgba(245, 158, 11, 0.4)'
    );

    // Polar Ice Caps
    ctx.fillStyle = 'rgba(241, 245, 249, 0.65)';
    ctx.fillRect(0, 0, canvas.width, 35);
    ctx.fillRect(0, canvas.height - 45, canvas.width, 45);

    // 4. City Light Nodes / Scientific Knowledge Centers (glowing dots)
    const pointsOfInterest: [number, number, string][] = [
      [165, 50, '#38bdf8'], [175, 48, '#818cf8'], [95, 52, '#38bdf8'],
      [245, 55, '#a855f7'], [190, 95, '#f59e0b'], [100, 110, '#34d399'],
      [180, 65, '#ec4899'], [280, 115, '#38bdf8'], [80, 45, '#38bdf8'],
    ];

    pointsOfInterest.forEach(([px, py, col]) => {
      const x = (px / 360) * canvas.width;
      const y = (py / 180) * canvas.height;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();

      // Glow halo
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fillStyle = col.replace(')', ', 0.25)').replace('rgb', 'rgba');
      ctx.fill();
    });

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };

  // Generate delicate Cloud Layer Texture
  const createCloudsTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new THREE.CanvasTexture(canvas);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';

    // Swirling cloud bands
    for (let i = 0; i < 40; i++) {
      const cx = (i * 27) % canvas.width;
      const cy = 120 + Math.sin(i * 0.5) * 160 + (i % 5) * 20;
      const r = 25 + (i % 6) * 12;

      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.8, r * 0.6, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Check WebGL availability
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
    if (!gl) {
      setIsWebGlSupported(false);
      return;
    }

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 480;

    // 1. Scene setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera setup
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 3.4);

    // 3. Renderer setup
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    // 4. Lighting Rig
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xe0f2fe, 2.2);
    sunLight.position.set(5, 3, 4);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rimLight.position.set(-4, -2, -2);
    scene.add(rimLight);

    // 5. Globe Group (Parent for rotation)
    const globeGroup = new THREE.Group();
    globeGroup.rotation.x = 0.22; // Earth's ~23.5° axial tilt
    scene.add(globeGroup);
    globeGroupRef.current = globeGroup;

    // 6. Earth Sphere Geometry & Material
    const earthGeometry = new THREE.SphereGeometry(1.0, 64, 64);
    const earthTexture = createEarthTexture();

    const earthMaterial = new THREE.MeshStandardMaterial({
      map: earthTexture,
      roughness: 0.65,
      metalness: 0.1,
      emissive: new THREE.Color(0x061933),
      emissiveIntensity: 0.25,
    });
    const earthMesh = new THREE.Mesh(earthGeometry, earthMaterial);
    globeGroup.add(earthMesh);

    // 7. Clouds Layer
    const cloudsGeometry = new THREE.SphereGeometry(1.018, 48, 48);
    const cloudsTexture = createCloudsTexture();
    const cloudsMaterial = new THREE.MeshStandardMaterial({
      map: cloudsTexture,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
    });
    const cloudsMesh = new THREE.Mesh(cloudsGeometry, cloudsMaterial);
    globeGroup.add(cloudsMesh);
    cloudsRef.current = cloudsMesh;

    // 8. Atmosphere Outer Soft Glow Shell
    const atmosphereGeometry = new THREE.SphereGeometry(1.08, 48, 48);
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
          gl_FragColor = vec4(0.22, 0.74, 0.98, 1.0) * intensity * 0.9;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
    });
    const atmosphereMesh = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
    globeGroup.add(atmosphereMesh);
    atmosphereRef.current = atmosphereMesh;

    // 9. Hotspot Markers (Procedural luminous rings & beacons)
    const markerGroup = new THREE.Group();
    globeGroup.add(markerGroup);

    KNOWLEDGE_HOTSPOTS.forEach((spot) => {
      const pos = latLonToVector3(spot.lat, spot.lon, 1.025);

      // Core point
      const pointGeo = new THREE.SphereGeometry(0.022, 16, 16);
      const pointMat = new THREE.MeshBasicMaterial({ color: spot.color });
      const pointMesh = new THREE.Mesh(pointGeo, pointMat);
      pointMesh.position.copy(pos);
      markerGroup.add(pointMesh);

      // Pulsing ring
      const ringGeo = new THREE.RingGeometry(0.028, 0.045, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: spot.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.copy(pos);
      ringMesh.lookAt(new THREE.Vector3(0, 0, 0));
      markerGroup.add(ringMesh);
    });

    // 10. Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();

      if (globeGroupRef.current) {
        // Fast spin on click
        if (spinTargetAngleRef.current !== null) {
          const diff = spinTargetAngleRef.current - globeGroupRef.current.rotation.y;
          if (Math.abs(diff) > 0.04) {
            globeGroupRef.current.rotation.y += diff * 0.08;
          } else {
            spinTargetAngleRef.current = null;
            setIsSpinningFast(false);
          }
        } else if (!isDraggingRef.current) {
          // Natural idle rotation
          globeGroupRef.current.rotation.y += rotationVelocityRef.current.y;
          globeGroupRef.current.rotation.x += (0.22 - globeGroupRef.current.rotation.x) * 0.03;
        }

        // Rotate clouds slightly faster for realistic dynamic atmosphere
        if (cloudsRef.current) {
          cloudsRef.current.rotation.y += 0.0006;
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    // 11. Responsive Resize Observer
    const handleResize = () => {
      if (!container || !renderer) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // 12. Cleanup on unmount
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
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

  // Mouse & Touch Drag Controls
  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current || !globeGroupRef.current) return;

    const deltaX = e.clientX - previousMousePositionRef.current.x;
    const deltaY = e.clientY - previousMousePositionRef.current.y;

    globeGroupRef.current.rotation.y += deltaX * 0.008;
    globeGroupRef.current.rotation.x = Math.max(-0.6, Math.min(0.6, globeGroupRef.current.rotation.x + deltaY * 0.006));

    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  // Click on Globe: smooth 360 degree spin and return
  const handleGlobeClick = () => {
    if (globeGroupRef.current && spinTargetAngleRef.current === null) {
      setIsSpinningFast(true);
      spinTargetAngleRef.current = globeGroupRef.current.rotation.y + Math.PI * 2;
    }
  };

  const handleSelectHotspot = (spot: Hotspot) => {
    setActiveHotspot(spot);
    if (onSelectCategory) {
      onSelectCategory(spot.category);
    }
  };

  return (
    <div className={`relative flex flex-col items-center select-none ${className}`}>
      {/* 3D Canvas Container */}
      <div
        className="relative w-full max-w-[460px] aspect-square rounded-3xl overflow-hidden border border-slate-800 bg-radial from-slate-900/90 via-slate-950 to-slate-950 shadow-2xl shadow-indigo-950/60 cursor-grab active:cursor-grabbing group transition-all"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onClick={handleGlobeClick}
        title="Нажмите для вращения на 360° или перетаскивайте мышью/касанием"
      >
        {/* Glow halo behind globe */}
        <div
          className={`absolute inset-0 rounded-full bg-gradient-to-tr from-cyan-500/15 via-indigo-600/20 to-transparent blur-2xl transition-opacity duration-700 pointer-events-none ${
            isHovered ? 'opacity-100' : 'opacity-60'
          }`}
        />

        {/* Top Badges & Controls */}
        <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between pointer-events-auto z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/80 border border-cyan-500/30 text-[11px] font-bold text-cyan-300 backdrop-blur-md shadow-md">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span>3D Интерактивная Земля</span>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              handleGlobeClick();
            }}
            className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 backdrop-blur-md text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
            title="Оборот Земли на 360°"
          >
            <RotateCw className={`w-3.5 h-3.5 text-cyan-400 ${isSpinningFast ? 'animate-spin' : ''}`} />
            <span className="text-[10px]">Вращение</span>
          </button>
        </div>

        {/* WebGL Canvas Mounting Point */}
        <div ref={containerRef} className="w-full h-full" />

        {/* Fallback if WebGL is disabled */}
        {!isWebGlSupported && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-950">
            <GlobeIcon className="w-16 h-16 text-cyan-400 mb-3 animate-pulse" />
            <h4 className="text-sm font-bold text-white mb-1">Планета Земля • База знаний</h4>
            <p className="text-xs text-slate-400 max-w-xs">
              Академическая энциклопедия фундаментальных открытий человечества
            </p>
          </div>
        )}

        {/* Drag Hint Overlay */}
        <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-[10px] text-slate-400 pointer-events-none z-10">
          <span className="bg-slate-950/75 px-2.5 py-1 rounded-lg border border-slate-800 backdrop-blur-xs flex items-center gap-1">
            <Compass className="w-3 h-3 text-cyan-400" />
            <span>Тяните для свободного обзора</span>
          </span>
          <span className="bg-slate-950/75 px-2 py-1 rounded-lg border border-slate-800 backdrop-blur-xs text-indigo-300 font-mono">
            16:9 • 3D PBR
          </span>
        </div>
      </div>

      {/* Interactive Category Chips under the Globe */}
      <div className="w-full max-w-[460px] mt-4 space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            <span>Регионы и категории знаний</span>
          </span>
          <span className="text-[10px] text-slate-500">Нажмите на тему</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {KNOWLEDGE_HOTSPOTS.map((spot) => {
            const isSelected = activeHotspot?.id === spot.id;
            return (
              <button
                key={spot.id}
                onClick={() => handleSelectHotspot(spot)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'bg-indigo-950/80 border-indigo-400 shadow-md ring-1 ring-indigo-500/50 scale-[1.02]'
                    : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 hover:bg-slate-850'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: spot.color }} />
                  <span className="text-[9px] font-bold text-slate-400">{spot.category}</span>
                </div>
                <div className="text-[11px] font-bold text-white line-clamp-1">{spot.name}</div>
              </button>
            );
          })}
        </div>

        {/* Selected hotspot information toast */}
        {activeHotspot && (
          <div className="p-3 rounded-2xl bg-slate-900/90 border border-indigo-500/40 shadow-lg flex items-center justify-between gap-3 animate-fadeIn">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: activeHotspot.color }} />
                <span>{activeHotspot.name}</span>
              </div>
              <p className="text-[11px] text-slate-300">{activeHotspot.description}</p>
            </div>
            {onExploreKnowledge && (
              <button
                onClick={onExploreKnowledge}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold transition-all shrink-0 flex items-center gap-1 cursor-pointer shadow-md"
              >
                <span>Изучить</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        {/* Primary Action Button: "Исследовать знания" */}
        <button
          onClick={onExploreKnowledge}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white text-sm font-extrabold shadow-xl shadow-indigo-600/30 hover:shadow-indigo-600/50 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-cyan-200" />
          <span>Исследовать знания</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
