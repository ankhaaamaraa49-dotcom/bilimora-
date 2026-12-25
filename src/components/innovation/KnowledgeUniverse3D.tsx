import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Play,
  Pause,
  Search,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import type { Loc3 } from '../../data/innovationData.ts';

interface StarTopic {
  id: string;
  name: Loc3;
  planets: Loc3[];
  offset: [number, number, number];
}

interface GalaxyNode {
  id: string;
  color: number;
  hex: string;
  pos: [number, number, number];
  name: Loc3;
  summary: Loc3;
  stars: StarTopic[];
  linksTo: string[];
}

const GALAXIES: GalaxyNode[] = [
  {
    id: 'math',
    color: 0x3b82f6,
    hex: '#3B82F6',
    pos: [0, 0, 0],
    name: { ru: 'Математика', mn: 'Математик', en: 'Mathematics' },
    summary: {
      ru: 'Фундаментальный язык доказательств, структур, оптимизации и симметрии.',
      mn: 'Баталгаа, бүтэц, оновчлол болон тэгш хэмийн суурь хэл.',
      en: 'Foundational language of proof, structure, optimization, and symmetry.',
    },
    stars: [
      {
        id: 'calc',
        name: { ru: 'Анализ', mn: 'Матанализ', en: 'Calculus' },
        planets: [
          { ru: 'Производная', mn: 'Уламжлал', en: 'Derivatives' },
          { ru: 'Интеграл', mn: 'Интеграл', en: 'Integrals' },
          { ru: 'Ряды Фурье', mn: 'Фурье цуваа', en: 'Fourier Series' },
        ],
        offset: [2.4, 0.5, 1.5],
      },
      {
        id: 'linalg',
        name: { ru: 'Линейная алгебра', mn: 'Шугаман алгебр', en: 'Linear Algebra' },
        planets: [
          { ru: 'Векторы', mn: 'Вектор', en: 'Vectors' },
          { ru: 'Собственные значения', mn: 'Өөрийн утга', en: 'Eigenvalues' },
        ],
        offset: [-2.3, -0.4, 1.6],
      },
      {
        id: 'prob',
        name: { ru: 'Вероятность', mn: 'Магадлал', en: 'Probability' },
        planets: [
          { ru: 'Теорема Байеса', mn: 'Байесийн теорем', en: 'Bayes Rule' },
          { ru: 'Энтропия', mn: 'Энтропи', en: 'Entropy' },
        ],
        offset: [0.3, 1.2, -2.5],
      },
    ],
    linksTo: ['physics', 'cs', 'econ', 'eng'],
  },
  {
    id: 'physics',
    color: 0x06b6d4,
    hex: '#06B6D4',
    pos: [-9.2, 2.1, -3.2],
    name: { ru: 'Физика', mn: 'Физик', en: 'Physics' },
    summary: {
      ru: 'Законы сохранения, поля, квантовая динамика и астрофизика.',
      mn: 'Хадгалагдах хууль, орон, квантын динамик ба астрофизик.',
      en: 'Conservation laws, fields, quantum dynamics, and astrophysics.',
    },
    stars: [
      {
        id: 'mech',
        name: { ru: 'Механика', mn: 'Механик', en: 'Mechanics' },
        planets: [
          { ru: 'Импульс', mn: 'Импульс', en: 'Momentum' },
          { ru: 'Энергия', mn: 'Энерги', en: 'Energy' },
        ],
        offset: [-2.0, 0.7, 1.6],
      },
      {
        id: 'em',
        name: { ru: 'Электромагнетизм', mn: 'Цахилгаан соронзон', en: 'Electromagnetism' },
        planets: [
          { ru: 'Волны', mn: 'Долгион', en: 'Waves' },
          { ru: 'Оптика', mn: 'Оптик', en: 'Optics' },
        ],
        offset: [2.0, -0.5, -1.7],
      },
      {
        id: 'qm',
        name: { ru: 'Квантовая физика', mn: 'Квантын физик', en: 'Quantum Physics' },
        planets: [
          { ru: 'Суперпозиция', mn: 'Суперпозиц', en: 'Superposition' },
          { ru: 'Спин', mn: 'Спин', en: 'Spin' },
        ],
        offset: [0.4, 1.6, 1.7],
      },
    ],
    linksTo: ['math', 'chem', 'eng'],
  },
  {
    id: 'cs',
    color: 0x8b5cf6,
    hex: '#8B5CF6',
    pos: [9.2, 2.4, -3.0],
    name: { ru: 'Информатика', mn: 'Мэдээлэл зүй', en: 'Computer Science' },
    summary: {
      ru: 'Алгоритмы, теория информации, нейронные сети и формальная логика.',
      mn: 'Алгоритм, мэдээллийн онол, нейрон сүлжээ ба формаль логик.',
      en: 'Algorithms, information theory, neural networks, and formal logic.',
    },
    stars: [
      {
        id: 'algo',
        name: { ru: 'Алгоритмы', mn: 'Алгоритм', en: 'Algorithms' },
        planets: [
          { ru: 'Графы', mn: 'Граф', en: 'Graphs' },
          { ru: 'Сложность', mn: 'Нарийн төвөгтэй байдал', en: 'Complexity' },
        ],
        offset: [2.1, 0.4, 1.4],
      },
      {
        id: 'ml',
        name: { ru: 'Машинное обучение', mn: 'Машин сургалт', en: 'Machine Learning' },
        planets: [
          { ru: 'Градиентный спуск', mn: 'Градиент бууралт', en: 'Gradient Descent' },
          { ru: 'Внимание', mn: 'Анхаарал', en: 'Attention' },
        ],
        offset: [-1.8, 0.9, -1.7],
      },
    ],
    linksTo: ['math', 'econ', 'chem'],
  },
  {
    id: 'chem',
    color: 0x10b981,
    hex: '#10B981',
    pos: [-6.6, -3.2, 6.4],
    name: { ru: 'Химия и Био', mn: 'Хими ба Био', en: 'Chem & Bio' },
    summary: {
      ru: 'Молекулярные связи, термодинамика реакций, генетика и экосистемы.',
      mn: 'Молекулын холбоо, урвалын термодинамик, генетик ба экосистем.',
      en: 'Molecular bonds, reaction thermodynamics, genetics, and ecosystems.',
    },
    stars: [
      {
        id: 'mol',
        name: { ru: 'Молекулы', mn: 'Молекул', en: 'Molecules' },
        planets: [
          { ru: 'Катализ', mn: 'Катализ', en: 'Catalysis' },
          { ru: 'Равновесие', mn: 'Тэнцвэр', en: 'Equilibrium' },
        ],
        offset: [2.0, -0.4, 1.5],
      },
      {
        id: 'bio',
        name: { ru: 'Системная биология', mn: 'Системийн биологи', en: 'Systems Biology' },
        planets: [
          { ru: 'ДНК', mn: 'ДНХ', en: 'DNA' },
          { ru: 'Эффект Бора', mn: 'Борын нөлөө', en: 'Bohr Effect' },
        ],
        offset: [-1.8, 0.6, -1.5],
      },
    ],
    linksTo: ['physics', 'cs'],
  },
  {
    id: 'econ',
    color: 0xf59e0b,
    hex: '#F59E0B',
    pos: [7.1, -3.0, 6.0],
    name: { ru: 'Экономика', mn: 'Эдийн засаг', en: 'Economics' },
    summary: {
      ru: 'Теория игр, равновесие ресурсов, причинность и принятие решений.',
      mn: 'Тоглоомын онол, нөөцийн тэнцвэр, шалтгаант холбоо ба шийдвэр гаргалт.',
      en: 'Game theory, resource equilibrium, causality, and decision making.',
    },
    stars: [
      {
        id: 'games',
        name: { ru: 'Теория игр', mn: 'Тоглоомын онол', en: 'Game Theory' },
        planets: [
          { ru: 'Нэш', mn: 'Нэш', en: 'Nash Equilibrium' },
          { ru: 'Стимулы', mn: 'Хөшүүрэг', en: 'Incentives' },
        ],
        offset: [1.9, 0.5, -1.4],
      },
      {
        id: 'macro',
        name: { ru: 'Макромодели', mn: 'Макро загвар', en: 'Macro Models' },
        planets: [
          { ru: 'Инфляция', mn: 'Инфляц', en: 'Inflation' },
          { ru: 'Рост', mn: 'Өсөлт', en: 'Growth' },
        ],
        offset: [-1.8, -0.5, 1.5],
      },
    ],
    linksTo: ['math', 'cs'],
  },
  {
    id: 'eng',
    color: 0xf43f5e,
    hex: '#F43F5E',
    pos: [0.4, 5.6, -7.8],
    name: { ru: 'Инженерия', mn: 'Инженерчлэл', en: 'Engineering' },
    summary: {
      ru: 'Преобразование научных законов в устойчивые конструкции, роботы и энергосети.',
      mn: 'Шинжлэх ухааны хуулийг тогтвортой бүтэц, робот ба эрчим хүчний сүлжээ болгох.',
      en: 'Translating physical laws into resilient structures, robotics, and energy grids.',
    },
    stars: [
      {
        id: 'ctrl',
        name: { ru: 'Теория управления', mn: 'Удирдлагын онол', en: 'Control Theory' },
        planets: [
          { ru: 'Обратная связь', mn: 'Эргэх холбоо', en: 'Feedback Loops' },
          { ru: 'Надёжность', mn: 'Найдвартай байдал', en: 'Redundancy' },
        ],
        offset: [2.0, -0.5, 1.5],
      },
    ],
    linksTo: ['math', 'physics'],
  },
];

function createSoftGlowTexture(hex: string): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.28, hex);
  grad.addColorStop(0.65, hex + '44');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface KnowledgeUniversePanelProps {
  exploredIds?: string[];
  onExploreGalaxy?: (id: string) => void;
  onSendToGenome?: (idea: string) => void;
  onSendToCouncil?: (hypothesis: string) => void;
}

export const KnowledgeUniversePanel: React.FC<KnowledgeUniversePanelProps> = ({
  exploredIds = [],
  onExploreGalaxy,
  onSendToGenome,
  onSendToCouncil,
}) => {
  const { lang, tr } = useLanguage();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelElsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const [selectedId, setSelectedId] = useState<string>('math');
  const [selectedStarId, setSelectedStarId] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [playing, setPlaying] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');

  const playingRef = useRef<boolean>(true);
  const selectedRef = useRef<string>('math');
  const cameraTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const cameraGoalPosRef = useRef<THREE.Vector3 | null>(null);
  const flyFramesRef = useRef<number>(0);

  const selectedGalaxy = GALAXIES.find((g) => g.id === selectedId) || GALAXIES[0];
  const selectedStar = selectedGalaxy.stars.find((s) => s.id === selectedStarId) || null;

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    selectedRef.current = selectedId;
    onExploreGalaxy?.(selectedId);
    const g = GALAXIES.find((item) => item.id === selectedId);
    if (g) {
      cameraTargetRef.current.set(g.pos[0], g.pos[1], g.pos[2]);
      cameraGoalPosRef.current = new THREE.Vector3(g.pos[0] + 6.5, g.pos[1] + 4.8, g.pos[2] + 10.5);
      flyFramesRef.current = 120;
    }
  }, [selectedId, onExploreGalaxy]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050814);
    scene.fog = new THREE.FogExp2(0x050814, 0.014);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 180);
    camera.position.set(13, 10, 22);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    scene.add(new THREE.HemisphereLight(0x93c5fd, 0x0b1120, 1.0));
    const key = new THREE.DirectionalLight(0xfff7ed, 1.6);
    key.position.set(14, 20, 12);
    scene.add(key);

    const disposableGeos: THREE.BufferGeometry[] = [];
    const disposableMats: THREE.Material[] = [];
    const disposableTex: THREE.Texture[] = [];
    const clickables: THREE.Object3D[] = [];

    // Deep background nebula stars
    const bgCount = 650;
    const bgPos = new Float32Array(bgCount * 3);
    for (let i = 0; i < bgCount; i++) {
      const r = 28 + ((i * 73) % 45);
      const theta = i * 2.39996;
      const phi = Math.acos(1 - 2 * ((i + 0.5) / bgCount));
      bgPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      bgPos[i * 3 + 1] = r * Math.cos(phi) * 0.6;
      bgPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute('position', new THREE.BufferAttribute(bgPos, 3));
    const whiteGlow = createSoftGlowTexture('#CBD5E1');
    const bgMat = new THREE.PointsMaterial({
      size: 0.45,
      map: whiteGlow,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(bgGeo, bgMat));
    disposableGeos.push(bgGeo);
    disposableMats.push(bgMat);
    disposableTex.push(whiteGlow);

    // Animated signal packets traveling along dependency arcs
    interface ArcPacket {
      curve: THREE.QuadraticBezierCurve3;
      mesh: THREE.Mesh;
      speed: number;
      phase: number;
      fromId: string;
      toId: string;
    }
    const arcPackets: ArcPacket[] = [];
    const packetGeo = new THREE.SphereGeometry(0.14, 10, 10);
    disposableGeos.push(packetGeo);

    const seenPairs = new Set<string>();
    GALAXIES.forEach((g, gIdx) => {
      g.linksTo.forEach((targetId, lIdx) => {
        const pairKey = [g.id, targetId].sort().join(':');
        if (seenPairs.has(pairKey)) return;
        seenPairs.add(pairKey);
        const target = GALAXIES.find((x) => x.id === targetId);
        if (!target) return;
        const p1 = new THREE.Vector3(...g.pos);
        const p2 = new THREE.Vector3(...target.pos);
        const mid = p1.clone().add(p2).multiplyScalar(0.5);
        mid.y += 2.6;
        const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
        const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.04, 6, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: 0x64748b,
          emissive: g.color,
          emissiveIntensity: 0.4,
          roughness: 0.5,
          metalness: 0.3,
          transparent: true,
          opacity: 0.5,
        });
        scene.add(new THREE.Mesh(tubeGeo, tubeMat));
        disposableGeos.push(tubeGeo);
        disposableMats.push(tubeMat);

        const pktMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
        const pktMesh = new THREE.Mesh(packetGeo, pktMat);
        scene.add(pktMesh);
        disposableMats.push(pktMat);
        arcPackets.push({
          curve,
          mesh: pktMesh,
          speed: 0.14 + ((gIdx + lIdx) % 3) * 0.04,
          phase: (gIdx * 0.31 + lIdx * 0.19) % 1,
          fromId: g.id,
          toId: targetId,
        });
      });
    });

    // Galaxies: spiral dust disk + glowing core + beveled gyro rings + orbiting stars/planets
    const coreGeo = new THREE.IcosahedronGeometry(0.92, 3);
    const ringGeoA = new THREE.TorusGeometry(1.65, 0.045, 10, 64);
    const ringGeoB = new THREE.TorusGeometry(2.15, 0.025, 8, 64);
    const starNodeGeo = new THREE.SphereGeometry(0.3, 16, 16);
    const planetGeo = new THREE.SphereGeometry(0.14, 12, 12);
    disposableGeos.push(coreGeo, ringGeoA, ringGeoB, starNodeGeo, planetGeo);

    interface OrbitPlanet {
      mesh: THREE.Mesh;
      center: THREE.Vector3;
      radius: number;
      speed: number;
      angle: number;
    }
    const orbitPlanets: OrbitPlanet[] = [];
    const galaxySpinGroups: Array<{ group: THREE.Group; ringA: THREE.Mesh; ringB: THREE.Mesh; dust: THREE.Points }> = [];

    GALAXIES.forEach((g) => {
      const group = new THREE.Group();
      group.position.set(...g.pos);

      // Spiral dust arm cloud
      const armCount = 120;
      const armPos = new Float32Array(armCount * 3);
      for (let i = 0; i < armCount; i++) {
        const arm = i % 2;
        const t = i / armCount;
        const r = 1.2 + t * 3.1;
        const theta = arm * Math.PI + t * 4.4 + ((i * 19) % 10) * 0.06;
        armPos[i * 3] = Math.cos(theta) * r;
        armPos[i * 3 + 1] = (((i * 37) % 100) / 100 - 0.5) * 0.45;
        armPos[i * 3 + 2] = Math.sin(theta) * r;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute('position', new THREE.BufferAttribute(armPos, 3));
      const glowTex = createSoftGlowTexture(g.hex);
      const dustMat = new THREE.PointsMaterial({
        size: 0.45,
        map: glowTex,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const dust = new THREE.Points(dustGeo, dustMat);
      group.add(dust);
      disposableGeos.push(dustGeo);
      disposableMats.push(dustMat);
      disposableTex.push(glowTex);

      // Core sprite halo
      const haloMat = new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(4.5, 4.5, 1);
      group.add(halo);
      disposableMats.push(haloMat);

      const coreMat = new THREE.MeshStandardMaterial({
        color: g.color,
        emissive: g.color,
        emissiveIntensity: 0.65,
        roughness: 0.22,
        metalness: 0.78,
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      coreMesh.userData = { galaxyId: g.id };
      clickables.push(coreMesh);
      group.add(coreMesh);
      disposableMats.push(coreMat);

      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.18,
        metalness: 0.92,
      });
      const ringA = new THREE.Mesh(ringGeoA, ringMat);
      ringA.rotation.x = Math.PI * 0.42;
      group.add(ringA);
      const ringB = new THREE.Mesh(ringGeoB, ringMat);
      ringB.rotation.set(Math.PI * 0.3, Math.PI * 0.25, 0);
      group.add(ringB);
      disposableMats.push(ringMat);

      galaxySpinGroups.push({ group, ringA, ringB, dust });

      g.stars.forEach((s, idx) => {
        const sPos = new THREE.Vector3(...s.offset);
        const sMat = new THREE.MeshStandardMaterial({
          color: 0xf8fafc,
          emissive: g.color,
          emissiveIntensity: 0.42,
          roughness: 0.3,
          metalness: 0.45,
        });
        const sMesh = new THREE.Mesh(starNodeGeo, sMat);
        sMesh.position.copy(sPos);
        sMesh.userData = { galaxyId: g.id, starId: s.id };
        clickables.push(sMesh);
        group.add(sMesh);
        disposableMats.push(sMat);

        const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), sPos]);
        const lineMat = new THREE.LineBasicMaterial({ color: g.color, transparent: true, opacity: 0.45 });
        group.add(new THREE.Line(lineGeo, lineMat));
        disposableGeos.push(lineGeo);
        disposableMats.push(lineMat);

        // Faint planet orbit ring
        const orbitGeo = new THREE.RingGeometry(0.7, 0.72, 32);
        const orbitMat = new THREE.MeshBasicMaterial({
          color: g.color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.25,
        });
        const orbitRing = new THREE.Mesh(orbitGeo, orbitMat);
        orbitRing.position.copy(sPos);
        orbitRing.rotation.x = Math.PI / 2;
        group.add(orbitRing);
        disposableGeos.push(orbitGeo);
        disposableMats.push(orbitMat);

        s.planets.forEach((_, pIdx) => {
          const pMat = new THREE.MeshStandardMaterial({
            color: g.color,
            emissive: g.color,
            emissiveIntensity: 0.25,
            roughness: 0.45,
            metalness: 0.2,
          });
          const pMesh = new THREE.Mesh(planetGeo, pMat);
          group.add(pMesh);
          disposableMats.push(pMat);
          orbitPlanets.push({
            mesh: pMesh,
            center: sPos,
            radius: 0.71,
            speed: 0.75 + pIdx * 0.22,
            angle: idx * 1.1 + pIdx * 2.1,
          });
        });
      });

      scene.add(group);
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4;
    controls.maxDistance = 46;
    controls.addEventListener('start', () => {
      cameraGoalPosRef.current = null;
      flyFramesRef.current = 0;
    });

    const _proj = new THREE.Vector3();
    const updateProjectedLabels = () => {
      const w = container.clientWidth || width;
      const h = container.clientHeight || height;
      GALAXIES.forEach((g) => {
        const el = labelElsRef.current[g.id];
        if (!el) return;
        _proj.set(g.pos[0], g.pos[1] + 1.9, g.pos[2]).project(camera);
        if (_proj.z > 1 || _proj.z < -1) {
          el.style.opacity = '0';
          return;
        }
        const x = (_proj.x * 0.5 + 0.5) * w;
        const y = (-_proj.y * 0.5 + 0.5) * h;
        el.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        el.style.opacity = '1';
      });
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const handlePointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      if (hits.length > 0) {
        const { galaxyId, starId } = hits[0].object.userData as { galaxyId?: string; starId?: string };
        if (galaxyId) {
          setSelectedId(galaxyId);
          setSelectedStarId(starId || null);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastTs = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl && gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (playingRef.current) {
        elapsed += dt;
        galaxySpinGroups.forEach((entry, idx) => {
          entry.dust.rotation.y += dt * (0.08 + (idx % 3) * 0.02);
          entry.ringA.rotation.z += dt * 0.25;
          entry.ringB.rotation.y -= dt * 0.18;
        });
        orbitPlanets.forEach((p) => {
          const a = p.angle + elapsed * p.speed;
          p.mesh.position.set(
            p.center.x + Math.cos(a) * p.radius,
            p.center.y + Math.sin(a * 2) * 0.08,
            p.center.z + Math.sin(a) * p.radius
          );
        });
        arcPackets.forEach((pkt) => {
          const t = (pkt.phase + elapsed * pkt.speed) % 1;
          pkt.curve.getPoint(t, pkt.mesh.position);
          const highlighted = pkt.fromId === selectedRef.current || pkt.toId === selectedRef.current;
          pkt.mesh.scale.setScalar(highlighted ? 1.55 : 0.8);
        });
      }

      if (cameraGoalPosRef.current && flyFramesRef.current > 0) {
        flyFramesRef.current -= 1;
        const alpha = isSoftwareGl ? 1 : 1 - Math.exp(-4.5 * dt);
        camera.position.lerp(cameraGoalPosRef.current, alpha);
        controls.target.lerp(cameraTargetRef.current, alpha);
        if (camera.position.distanceTo(cameraGoalPosRef.current) < 0.08 || isSoftwareGl) {
          cameraGoalPosRef.current = null;
          flyFramesRef.current = 0;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      updateProjectedLabels();

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (!isSoftwareGl) renderer.compile(scene, camera);
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      controls.dispose();
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      disposableTex.forEach((t) => t.dispose());
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const resetOverview = () => {
    cameraTargetRef.current.set(0, 0, 0);
    cameraGoalPosRef.current = new THREE.Vector3(13, 10, 22);
    flyFramesRef.current = 120;
    setSelectedStarId(null);
  };

  const filteredGalaxies = search.trim()
    ? GALAXIES.filter(
        (g) =>
          g.name[lang].toLowerCase().includes(search.toLowerCase()) ||
          g.stars.some(
            (s) =>
              s.name[lang].toLowerCase().includes(search.toLowerCase()) ||
              s.planets.some((p) => p[lang].toLowerCase().includes(search.toLowerCase()))
          )
      )
    : GALAXIES;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-mono text-[#64748B] dark:text-[#848077] mb-1">
            {tr(
              `Приоритет 04 · Изучено галактик: ${exploredIds.length}/6 · Живые сигналы между науками`,
              `Эрэмбэ 04 · Судалсан галактик: ${exploredIds.length}/6 · Амьд дохиотой 3D орчин`,
              `Priority 04 · Galaxies explored: ${exploredIds.length}/6 · Animated cross-domain cosmos`
            )}
          </p>
          <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
            Knowledge Universe 3D
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? tr('Пауза', 'Түр зогсоох', 'Pause') : tr('Орбиты', 'Эргэлт', 'Play')}</span>
          </button>
          <button
            type="button"
            onClick={resetOverview}
            className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{tr('Обзор', 'Ерөнхий', 'Overview')}</span>
          </button>
        </div>
      </div>

      {/* Relative viewport with isolated WebGL canvas + projected HTML labels + collapsible bottom dock */}
      <div className="relative rounded-xl border border-[#262A33] overflow-hidden bg-[#050814] h-[520px] sm:h-[580px]">
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Projected crisp 3D labels */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {GALAXIES.map((g) => (
            <button
              key={g.id}
              ref={(el) => {
                labelElsRef.current[g.id] = el;
              }}
              type="button"
              onClick={() => {
                setSelectedId(g.id);
                setSelectedStarId(null);
              }}
              className={`absolute top-0 left-0 pointer-events-auto px-2 py-0.5 rounded text-[10px] font-mono font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                selectedId === g.id
                  ? 'bg-white text-slate-950 border-white'
                  : 'bg-[#050814]/85 text-slate-200 border-white/20 hover:border-white/60'
              }`}
              style={{ opacity: 0 }}
            >
              <span className="inline-block w-1.5 h-1.5 rounded-full mr-1.5 align-middle" style={{ backgroundColor: g.hex }} />
              {g.name[lang]}
            </button>
          ))}
        </div>

        {/* Single collapsible bottom dock (no side panel clutter, no backdrop-filter) */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[94%] max-w-[940px] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="px-3 py-1 rounded-t-lg bg-[#0B0E17]/95 border border-b-0 border-white/15 text-[11px] font-mono text-slate-200 flex items-center gap-1 cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{dockOpen ? tr('Скрыть панель', 'Самбар нуух', 'Hide controls') : tr('Показать панель', 'Самбар нээх', 'Show controls')}</span>
          </button>

          {dockOpen && (
            <div className="w-full rounded-xl bg-[#0B0E17]/95 border border-white/15 p-3.5 space-y-3 text-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {filteredGalaxies.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(g.id);
                        setSelectedStarId(null);
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                        selectedId === g.id
                          ? 'bg-white text-slate-950 border-white'
                          : 'bg-slate-900/80 text-slate-200 border-white/15 hover:border-white/40'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: g.hex }} />
                      <span>{g.name[lang]}</span>
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={tr('Поиск темы...', 'Хайх...', 'Filter...')}
                    className="pl-7 pr-2.5 py-1 w-36 rounded-md bg-slate-900 border border-white/15 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-blue-400"
                  />
                </div>
              </div>

              {/* Active galaxy stars & concepts */}
              <div className="pt-2 border-t border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div>
                    <span className="font-bold text-white">{selectedGalaxy.name[lang]}</span>
                    <span className="text-slate-400"> · {selectedStar ? selectedStar.name[lang] : selectedGalaxy.summary[lang]}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedGalaxy.stars.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedStarId(s.id === selectedStarId ? null : s.id)}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono border cursor-pointer ${
                          selectedStarId === s.id
                            ? 'border-blue-400 bg-blue-500/20 text-blue-100'
                            : 'border-white/15 text-slate-300 hover:border-white/40'
                        }`}
                      >
                        ★ {s.name[lang]} ({s.planets.map((p) => p[lang]).join(', ')})
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {onSendToGenome && (
                    <button
                      type="button"
                      onClick={() => onSendToGenome(selectedStar ? selectedStar.name[lang] : selectedGalaxy.name[lang])}
                      className="px-2.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Idea Genome</span>
                    </button>
                  )}
                  {onSendToCouncil && (
                    <button
                      type="button"
                      onClick={() =>
                        onSendToCouncil(
                          tr(
                            `Как концепция «${selectedStar ? selectedStar.name.ru : selectedGalaxy.name.ru}» связывает фундаментальную науку с практическими задачами?`,
                            `«${selectedStar ? selectedStar.name.mn : selectedGalaxy.name.mn}» ойлголт суурь шинжлэх ухааныг практиктай хэрхэн холбодог вэ?`,
                            `How does "${selectedStar ? selectedStar.name.en : selectedGalaxy.name.en}" bridge fundamental theory with real-world engineering?`
                          )
                        )
                      }
                      className="px-2.5 py-1.5 rounded-md border border-white/25 hover:border-white text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <span>AI Council</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
