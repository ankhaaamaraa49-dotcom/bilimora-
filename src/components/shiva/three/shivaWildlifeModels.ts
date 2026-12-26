import * as THREE from 'three';
import type { ShivaAnimalState } from '../../../types/shiva.ts';
import { createSweptWingGeometry, createWolfTailGeometry } from './shiva3dShared.ts';

export interface WildlifeVisualSpec {
  id: string;
  titleRu: string;
  subtitleRu: string;
  scaleHint: number;
  cameraDist: number;
  cameraY: number;
  targetY: number;
  accentHex: string;
  isBird: boolean;
  traits: string[];
}

export const WILDLIFE_SPECS: Record<string, WildlifeVisualSpec> = {
  'deer-1': {
    id: 'deer-1',
    titleRu: 'Олень Альтаир',
    subtitleRu: 'Благородный самец-вожак',
    scaleHint: 1.08,
    cameraDist: 2.65,
    cameraY: 1.18,
    targetY: 0.72,
    accentHex: '#D97706',
    isBird: false,
    traits: ['Ветвистые рога (5 отростков)', 'Густая зимняя грива', 'Копытные суставы'],
  },
  'deer-2': {
    id: 'deer-2',
    titleRu: 'Лань Вега',
    subtitleRu: 'Грациозная пятнистая самка',
    scaleHint: 0.94,
    cameraDist: 2.38,
    cameraY: 1.05,
    targetY: 0.64,
    accentHex: '#F59E0B',
    isBird: false,
    traits: ['Пятнистая меховая шерсть', 'Безрогая изящная голова', 'Крупные чуткие уши'],
  },
  'deer-3': {
    id: 'deer-3',
    titleRu: 'Олень Кедр',
    subtitleRu: 'Таёжный молодой самец',
    scaleHint: 1.0,
    cameraDist: 2.48,
    cameraY: 1.1,
    targetY: 0.68,
    accentHex: '#92400E',
    isBird: false,
    traits: ['Компактные рога (3 отростка)', 'Серо-бурый подшерсток', 'Светлая грудка и круп'],
  },
  'hare-1': {
    id: 'hare-1',
    titleRu: 'Заяц Пушок',
    subtitleRu: 'Снежный пушистый беляк',
    scaleHint: 1.0,
    cameraDist: 1.18,
    cameraY: 0.44,
    targetY: 0.24,
    accentHex: '#38BDF8',
    isBird: false,
    traits: ['Уши-лодочки с чёрным краем', 'Пружинистые задние лапы', 'Усы и подвижный нос'],
  },
  'hare-2': {
    id: 'hare-2',
    titleRu: 'Заяц Искра',
    subtitleRu: 'Рыжий лесной русак',
    scaleHint: 1.02,
    cameraDist: 1.2,
    cameraY: 0.45,
    targetY: 0.24,
    accentHex: '#EA580C',
    isBird: false,
    traits: ['Огненно-рыжий бархатный мех', 'Янтарные глаза с бликом', 'Светлый живот и щёчки'],
  },
  'hare-3': {
    id: 'hare-3',
    titleRu: 'Заяц Снежок',
    subtitleRu: 'Серебристо-зимний беляк',
    scaleHint: 0.96,
    cameraDist: 1.15,
    cameraY: 0.43,
    targetY: 0.23,
    accentHex: '#60A5FA',
    isBird: false,
    traits: ['Серебристый зимний подшерсток', 'Контрастная кайма ушей', 'Пушистый многослойный хвост'],
  },
  'bird-1': {
    id: 'bird-1',
    titleRu: 'Сокол Орион',
    subtitleRu: 'Хищная птица неба',
    scaleHint: 1.28,
    cameraDist: 1.58,
    cameraY: 0.44,
    targetY: 0.08,
    accentHex: '#0EA5E9',
    isBird: true,
    traits: ['Многоперьевые серповидные крылья', 'Крючковатый клюв и восковица', 'Ястребиные когти и полосы'],
  },
  'bird-2': {
    id: 'bird-2',
    titleRu: 'Свиристель',
    subtitleRu: 'Таёжная хохлатая птица',
    scaleHint: 0.98,
    cameraDist: 1.2,
    cameraY: 0.34,
    targetY: 0.06,
    accentHex: '#EC4899',
    isBird: true,
    traits: ['Пышный хохолок из перьев', 'Чёрная маска и алые бляшки', 'Жёлтая кайма веерного хвоста'],
  },
  'bird-3': {
    id: 'bird-3',
    titleRu: 'Ласточка',
    subtitleRu: 'Стремительный летун',
    scaleHint: 0.96,
    cameraDist: 1.28,
    cameraY: 0.34,
    targetY: 0.05,
    accentHex: '#2563EB',
    isBird: true,
    traits: ['Иридисцентная кобальтовая спинка', 'Длинный хвост-вилочка', 'Каштановое горло'],
  },
  'bird-4': {
    id: 'bird-4',
    titleRu: 'Синица',
    subtitleRu: 'Певучая лесная птица',
    scaleHint: 0.88,
    cameraDist: 1.08,
    cameraY: 0.3,
    targetY: 0.05,
    accentHex: '#EAB308',
    isBird: true,
    traits: ['Лимонная грудка с галстуком', 'Чёрная шапочка и белые щёки', 'Многослойные маховые перья'],
  },
  'wolf-1': {
    id: 'wolf-1',
    titleRu: 'Серый Волк (Север)',
    subtitleRu: 'Полярный альфа-хищник',
    scaleHint: 1.08,
    cameraDist: 2.38,
    cameraY: 0.92,
    targetY: 0.56,
    accentHex: '#94A3B8',
    isBird: false,
    traits: ['Пышный многослойный воротник', 'Суставные прыжковые лапы', 'Янтарный хищный взгляд'],
  },
  'wolf-2': {
    id: 'wolf-2',
    titleRu: 'Волк Хребта',
    subtitleRu: 'Горный охотник стаи',
    scaleHint: 1.0,
    cameraDist: 2.28,
    cameraY: 0.86,
    targetY: 0.52,
    accentHex: '#64748B',
    isBird: false,
    traits: ['Графитовый мех с охрой', 'Рельефный череп и надбровья', 'Низкая спринтерская стойка'],
  },
  'bear-1': {
    id: 'bear-1',
    titleRu: 'Бурый Медведь',
    subtitleRu: 'Могучий таёжный гризли',
    scaleHint: 1.06,
    cameraDist: 3.18,
    cameraY: 1.38,
    targetY: 0.82,
    accentHex: '#B45309',
    isBird: false,
    traits: ['Цельноскульптурный плечевой горб', '5 изогнутых серповидных когтей', 'Посеребрённый густой мех'],
  },
  'showcase-irbis': {
    id: 'showcase-irbis',
    titleRu: 'Снежный барс (Ирбис)',
    subtitleRu: 'Редкий властелин Алтая и Гоби',
    scaleHint: 1.12,
    cameraDist: 2.55,
    cameraY: 0.96,
    targetY: 0.56,
    accentHex: '#38BDF8',
    isBird: false,
    traits: ['Розеточный пятнистый мех', 'Пышный длинный хвост-балансир', 'Изумрудные глаза и усы'],
  },
  'showcase-fox': {
    id: 'showcase-fox',
    titleRu: 'Рыжая лиса',
    subtitleRu: 'Стремительный степной охотник',
    scaleHint: 0.98,
    cameraDist: 1.98,
    cameraY: 0.78,
    targetY: 0.46,
    accentHex: '#EA580C',
    isBird: false,
    traits: ['Огненный мех и белая манишка', 'Чёрные гольфы и чуткие уши', 'Пышный хвост с белым кончиком'],
  },
  'showcase-eagle': {
    id: 'showcase-eagle',
    titleRu: 'Беркут',
    subtitleRu: 'Король горного неба',
    scaleHint: 1.38,
    cameraDist: 2.15,
    cameraY: 0.56,
    targetY: 0.14,
    accentHex: '#EAB308',
    isBird: true,
    traits: ['Золотистый затылочный плащ', 'Широкий многоперьевой размах', 'Крючковатый клюв и когти'],
  },
};

export const SHOWCASE_BONUS_IDS = ['showcase-irbis', 'showcase-fox', 'showcase-eagle'] as const;

export function getWildlifeSpec(
  animal: Pick<ShivaAnimalState, 'id' | 'species' | 'name'>
): WildlifeVisualSpec {
  const exact = WILDLIFE_SPECS[animal.id];
  if (exact) return exact;
  if (animal.species === 'deer') return { ...WILDLIFE_SPECS['deer-1'], id: animal.id, titleRu: animal.name };
  if (animal.species === 'hare') return { ...WILDLIFE_SPECS['hare-1'], id: animal.id, titleRu: animal.name };
  if (animal.species === 'bird') return { ...WILDLIFE_SPECS['bird-1'], id: animal.id, titleRu: animal.name };
  if (animal.species === 'wolf') return { ...WILDLIFE_SPECS['wolf-1'], id: animal.id, titleRu: animal.name };
  return { ...WILDLIFE_SPECS['bear-1'], id: animal.id, titleRu: animal.name };
}

/* -------------------------------------------------------------------------- */
/*                     ORGANIC LOFTING & SCULPTING HELPERS                    */
/* -------------------------------------------------------------------------- */

interface LoftStation {
  z: number;
  y: number;
  rx: number;
  ry: number;
  /** Pull dorsal spine upward slightly for natural ridge / shoulder blade */
  ridge?: number;
  /** Flatten lower belly contour */
  bellyFlat?: number;
  /** Optional lateral offset */
  x?: number;
}

/**
 * Generates a single seamless, anatomically sculpted 3D mesh lofted along a spine
 * using Catmull-Rom interpolation across elliptical/contoured cross-sections.
 * Computes clean UVs (u around girth, v along spine) and smooth vertex normals.
 */
function createLoftedBodyGeometry(
  stations: LoftStation[],
  radialSegs = 20,
  lengthSegs = 18
): THREE.BufferGeometry {
  const zCurve = new THREE.CatmullRomCurve3(
    stations.map((s) => new THREE.Vector3(s.x ?? 0, s.y, s.z)),
    false,
    'catmullrom',
    0.42
  );
  const rxCurve = new THREE.SplineCurve(
    stations.map((s, i) => new THREE.Vector2(i / (stations.length - 1), s.rx))
  );
  const ryCurve = new THREE.SplineCurve(
    stations.map((s, i) => new THREE.Vector2(i / (stations.length - 1), s.ry))
  );
  const ridgeCurve = new THREE.SplineCurve(
    stations.map((s, i) => new THREE.Vector2(i / (stations.length - 1), s.ridge ?? 0))
  );
  const flatCurve = new THREE.SplineCurve(
    stations.map((s, i) => new THREE.Vector2(i / (stations.length - 1), s.bellyFlat ?? 0))
  );

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= lengthSegs; i++) {
    const t = i / lengthSegs;
    const center = zCurve.getPointAt(t);
    const rx = Math.max(0.0025, rxCurve.getPointAt(t).y);
    const ry = Math.max(0.0025, ryCurve.getPointAt(t).y);
    const ridge = Math.max(0, ridgeCurve.getPointAt(t).y);
    const bellyFlat = Math.max(0, Math.min(0.65, flatCurve.getPointAt(t).y));

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const sx = Math.sin(theta);
      const sy = Math.cos(theta); // +1 top (dorsal), -1 bottom (ventral)

      let px = center.x + sx * rx;
      let py = center.y + sy * ry;

      // Dorsal ridge muscular taper
      if (sy > 0 && ridge > 0) {
        const dorsalFactor = Math.pow(sy, 2.2);
        py += dorsalFactor * ridge;
        px = center.x + (px - center.x) * (1 - dorsalFactor * 0.14);
      }
      // Subtle ventral flattening for natural ribcage/sternum
      if (sy < 0 && bellyFlat > 0) {
        py = center.y + sy * ry * (1 - bellyFlat * Math.pow(-sy, 1.4));
      }

      positions.push(px, py, center.z);
      uvs.push(u * 2, t * 2);
    }
  }

  const ringStride = radialSegs + 1;
  for (let i = 0; i < lengthSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * ringStride + j;
      const b = a + 1;
      const c = (i + 1) * ringStride + j;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a curved tapered horn / antler / claw / tail plume along a 3D Catmull-Rom path.
 */
function createTaperedTubeMesh(
  points: THREE.Vector3[],
  radiusStart: number,
  radiusEnd: number,
  mat: THREE.Material,
  segs = 14,
  radialSegs = 8,
  midBulge = 0
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, segs, radiusStart, radialSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const ringStride = radialSegs + 1;
  for (let i = 0; i < pos.count; i++) {
    const ringIdx = Math.floor(i / ringStride);
    const t = Math.min(1, ringIdx / segs);
    const center = curve.getPointAt(t);
    const baseTaper = THREE.MathUtils.lerp(1.0, radiusEnd / Math.max(0.0001, radiusStart), t);
    const bulge = Math.sin(t * Math.PI) * midBulge;
    const scale = Math.max(0.05, baseTaper + bulge);
    pos.setXYZ(
      i,
      center.x + (pos.getX(i) - center.x) * scale,
      center.y + (pos.getY(i) - center.y) * scale,
      center.z + (pos.getZ(i) - center.z) * scale
    );
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Generates a single beveled, gently cambered feather vane geometry along +X / -Z.
 */
function createFeatherVaneGeometry(length: number, width: number, curve = 0.015): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(width * 0.56, length * 0.25, width * 0.42, length * 0.82);
  shape.quadraticCurveTo(0, length * 1.06, -width * 0.34, length * 0.78);
  shape.quadraticCurveTo(-width * 0.48, length * 0.24, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 4,
    depth: 0.0045,
    bevelEnabled: true,
    bevelThickness: 0.0018,
    bevelSize: 0.0016,
    bevelSegments: 1,
  });
  geo.rotateX(-Math.PI / 2); // Lie flat along -Z
  // Apply subtle organic camber downward toward tip
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const t = Math.min(1, Math.max(0, -z / Math.max(0.01, length)));
    pos.setY(i, pos.getY(i) - t * t * curve);
  }
  geo.computeVertexNormals();
  return geo;
}

/* -------------------------------------------------------------------------- */
/*                     PAIRED PROCEDURAL PBR TEXTURES                         */
/* -------------------------------------------------------------------------- */

interface FurTexturePair {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

function createFurTexturePair(
  baseHex: string,
  streakHex: string,
  highlightHex: string,
  opts?: {
    dorsalDarkHex?: string;
    spots?: { color: string; count: number; soft?: boolean };
    grizzleAmount?: number;
  }
): FurTexturePair {
  const size = 256;
  const cColor = document.createElement('canvas');
  cColor.width = size;
  cColor.height = size;
  const ctxC = cColor.getContext('2d');

  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const ctxB = cBump.getContext('2d');

  let seed =
    baseHex.charCodeAt(1) * 131 +
    streakHex.charCodeAt(1) * 47 +
    highlightHex.charCodeAt(1) * 19;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  if (ctxC && ctxB) {
    ctxC.fillStyle = baseHex;
    ctxC.fillRect(0, 0, size, size);

    ctxB.fillStyle = '#707070';
    ctxB.fillRect(0, 0, size, size);

    // Subtle countershading along U (top dorsal darker, lower flanks warmer)
    if (opts?.dorsalDarkHex) {
      const grad = ctxC.createLinearGradient(0, 0, size, 0);
      grad.addColorStop(0, opts.dorsalDarkHex);
      grad.addColorStop(0.28, 'rgba(0,0,0,0)');
      grad.addColorStop(0.72, 'rgba(0,0,0,0)');
      grad.addColorStop(1, opts.dorsalDarkHex);
      ctxC.globalAlpha = 0.55;
      ctxC.fillStyle = grad;
      ctxC.fillRect(0, 0, size, size);
      ctxC.globalAlpha = 1;
    }

    // Soft undercoat mottling for organic depth
    for (let i = 0; i < 90; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 10 + rand() * 22;
      ctxC.fillStyle = i % 2 === 0 ? streakHex : highlightHex;
      ctxC.globalAlpha = 0.08 + rand() * 0.07;
      ctxC.beginPath();
      ctxC.arc(x, y, r, 0, Math.PI * 2);
      ctxC.fill();
    }

    // Dense layered directional fur strands (both color & bump map!)
    const strands = 1400;
    for (let i = 0; i < strands; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 7 + rand() * 15;
      const dx = (rand() - 0.5) * 3.5;
      const isHighlight = i % 4 === 0;
      const isGrizzle = opts?.grizzleAmount && rand() < opts.grizzleAmount;

      ctxC.strokeStyle = isGrizzle ? '#E8E0D4' : isHighlight ? highlightHex : streakHex;
      ctxC.globalAlpha = isGrizzle ? 0.34 : 0.22 + rand() * 0.28;
      ctxC.lineWidth = isGrizzle ? 1.0 : 0.9 + rand() * 1.4;
      ctxC.beginPath();
      ctxC.moveTo(x, y);
      ctxC.quadraticCurveTo(x + dx * 0.5, y + len * 0.5, x + dx, y + len);
      ctxC.stroke();

      ctxB.strokeStyle = isHighlight || isGrizzle ? '#D8D8D8' : '#323232';
      ctxB.globalAlpha = 0.32 + rand() * 0.34;
      ctxB.lineWidth = 1.1;
      ctxB.beginPath();
      ctxB.moveTo(x, y);
      ctxB.lineTo(x + dx, y + len);
      ctxB.stroke();
    }

    // Optional fawn spots (soft blurred radial edges for Лань Вега!)
    if (opts?.spots) {
      for (let i = 0; i < opts.spots.count; i++) {
        const x = 14 + rand() * (size - 28);
        const y = 14 + rand() * (size - 28);
        const rx = 5 + rand() * 7;
        const ry = 3.2 + rand() * 4.5;
        const angle = (rand() - 0.5) * 0.5;
        ctxC.save();
        ctxC.translate(x, y);
        ctxC.rotate(angle);
        ctxC.globalAlpha = 0.8;
        if (opts.spots.soft) {
          const g = ctxC.createRadialGradient(0, 0, 0.5, 0, 0, rx);
          g.addColorStop(0, opts.spots.color);
          g.addColorStop(0.65, opts.spots.color);
          g.addColorStop(1, 'rgba(255,243,199,0)');
          ctxC.fillStyle = g;
          ctxC.scale(1, ry / rx);
          ctxC.beginPath();
          ctxC.arc(0, 0, rx, 0, Math.PI * 2);
          ctxC.fill();
        } else {
          ctxC.fillStyle = opts.spots.color;
          ctxC.beginPath();
          ctxC.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctxC.fill();
        }
        ctxC.restore();
      }
    }
    ctxC.globalAlpha = 1;
    ctxB.globalAlpha = 1;
  }

  const map = new THREE.CanvasTexture(cColor);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

function createFeatherPlumagePair(
  baseHex: string,
  barbHex: string,
  barredHex?: string
): FurTexturePair {
  const size = 256;
  const cColor = document.createElement('canvas');
  cColor.width = size;
  cColor.height = size;
  const ctxC = cColor.getContext('2d');

  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const ctxB = cBump.getContext('2d');

  if (ctxC && ctxB) {
    ctxC.fillStyle = baseHex;
    ctxC.fillRect(0, 0, size, size);
    ctxB.fillStyle = '#7A7A7A';
    ctxB.fillRect(0, 0, size, size);

    // Overlapping scalloped feather tips
    for (let y = -12; y < size + 24; y += 22) {
      const offset = (Math.floor(y / 22) % 2) * 18;
      for (let x = -18; x < size + 36; x += 36) {
        ctxC.strokeStyle = barbHex;
        ctxC.globalAlpha = 0.28;
        ctxC.lineWidth = 1.4;
        ctxC.beginPath();
        ctxC.arc(x + offset, y, 18, 0.1 * Math.PI, 0.9 * Math.PI);
        ctxC.stroke();

        ctxB.strokeStyle = '#383838';
        ctxB.globalAlpha = 0.5;
        ctxB.lineWidth = 2;
        ctxB.beginPath();
        ctxB.arc(x + offset, y, 18, 0.1 * Math.PI, 0.9 * Math.PI);
        ctxB.stroke();

        // Fine shaft line
        ctxC.strokeStyle = barbHex;
        ctxC.globalAlpha = 0.18;
        ctxC.lineWidth = 1;
        ctxC.beginPath();
        ctxC.moveTo(x + offset, y);
        ctxC.lineTo(x + offset, y + 18);
        ctxC.stroke();
      }
    }

    if (barredHex) {
      ctxC.fillStyle = barredHex;
      ctxC.globalAlpha = 0.58;
      for (let y = 10; y < size; y += 22) {
        for (let x = 0; x < size; x += 26) {
          ctxC.beginPath();
          ctxC.ellipse(x + ((y / 22) % 2 === 0 ? 10 : 0), y, 8.5, 3.6, 0, 0, Math.PI * 2);
          ctxC.fill();
        }
      }
    }
    ctxC.globalAlpha = 1;
    ctxB.globalAlpha = 1;
  }

  const map = new THREE.CanvasTexture(cColor);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

function makeFurMaterial(
  pair: FurTexturePair,
  sheenHex: string,
  opts?: { roughness?: number; bumpScale?: number; sheen?: number; sheenRoughness?: number }
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    map: pair.map,
    bumpMap: pair.bumpMap,
    bumpScale: opts?.bumpScale ?? 0.016,
    roughness: opts?.roughness ?? 0.88,
    metalness: 0.02,
    sheen: opts?.sheen ?? 0.65,
    sheenColor: new THREE.Color(sheenHex),
    sheenRoughness: opts?.sheenRoughness ?? 0.72,
  });
}

function makeVelvetSolid(color: string, sheenHex?: string, roughness = 0.88): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.02,
    sheen: 0.55,
    sheenColor: new THREE.Color(sheenHex ?? color),
    sheenRoughness: 0.76,
  });
}

function makeWetKeratin(color: string, roughness = 0.22, clearcoat = 0.85): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.14,
    clearcoat,
    clearcoatRoughness: 0.18,
  });
}

/* -------------------------------------------------------------------------- */
/*                     SHARED WILDLIFE GEOMETRIES                             */
/* -------------------------------------------------------------------------- */

export interface SharedWildlifeGeometries {
  wingGeoL: THREE.BufferGeometry;
  wingGeoR: THREE.BufferGeometry;
  falconWingL: THREE.BufferGeometry;
  falconWingR: THREE.BufferGeometry;
  wolfTailGeo: THREE.BufferGeometry;
  primaryFeatherGeo: THREE.BufferGeometry;
  secondaryFeatherGeo: THREE.BufferGeometry;
  tailFeatherGeo: THREE.BufferGeometry;
}

export function createSharedWildlifeGeometries(): SharedWildlifeGeometries {
  return {
    wingGeoL: createSweptWingGeometry(-1),
    wingGeoR: createSweptWingGeometry(1),
    falconWingL: createSweptWingGeometry(-1),
    falconWingR: createSweptWingGeometry(1),
    wolfTailGeo: createWolfTailGeometry(),
    primaryFeatherGeo: createFeatherVaneGeometry(0.28, 0.056, 0.024),
    secondaryFeatherGeo: createFeatherVaneGeometry(0.19, 0.058, 0.014),
    tailFeatherGeo: createFeatherVaneGeometry(0.22, 0.052, 0.012),
  };
}

export function disposeSharedWildlifeGeometries(shared: SharedWildlifeGeometries): void {
  shared.wingGeoL.dispose();
  shared.wingGeoR.dispose();
  shared.falconWingL.dispose();
  shared.falconWingR.dispose();
  shared.wolfTailGeo.dispose();
  shared.primaryFeatherGeo.dispose();
  shared.secondaryFeatherGeo.dispose();
  shared.tailFeatherGeo.dispose();
}

/* -------------------------------------------------------------------------- */
/*                     MULTI-LAYER ANATOMICAL EYES                            */
/* -------------------------------------------------------------------------- */

function addLifelikeEye(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  r: number,
  irisHex: string,
  browMat?: THREE.Material,
  sideSign: -1 | 1 = 1
): void {
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(x, y, z);

  // Subtle recessed orbital rim / eyelid
  if (browMat) {
    const lid = new THREE.Mesh(
      new THREE.TorusGeometry(r * 1.05, r * 0.24, 6, 12, Math.PI * 1.35),
      browMat
    );
    lid.rotation.y = sideSign * 0.45;
    lid.rotation.z = sideSign * -0.22;
    eyeGroup.add(lid);
  }

  // Iris / cornea glossy sphere
  const irisMat = new THREE.MeshPhysicalMaterial({
    color: irisHex,
    roughness: 0.06,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const eyeball = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 12), irisMat);
  eyeGroup.add(eyeball);

  // Deep pupil facing outward-forward
  const pupil = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.56, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#030712' })
  );
  pupil.position.set(sideSign * r * 0.26, 0, r * 0.56);
  eyeGroup.add(pupil);

  // Crisp studio catchlight glint
  const glint = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.22, 6, 6),
    new THREE.MeshBasicMaterial({ color: '#FFFFFF' })
  );
  glint.position.set(sideSign * r * 0.36, r * 0.32, r * 0.78);
  eyeGroup.add(glint);
  eyeGroup.userData.isWildlifeEye = true;

  parent.add(eyeGroup);
}

/* -------------------------------------------------------------------------- */
/*                      ARTICULATED MULTI-FEATHER WING                        */
/* -------------------------------------------------------------------------- */

function buildMultiFeatherWing(
  side: -1 | 1,
  isFalcon: boolean,
  isSwallow: boolean,
  isWaxwing: boolean,
  covertMat: THREE.Material,
  flightMat: THREE.Material,
  accentMat: THREE.Material | undefined,
  shared: SharedWildlifeGeometries
): THREE.Group {
  const wing = new THREE.Group();

  // Muscular leading wing arm (patagium)
  const armLen = isFalcon ? 0.36 : isSwallow ? 0.33 : 0.23;
  const arm = createTaperedTubeMesh(
    [
      new THREE.Vector3(0, 0, 0.03),
      new THREE.Vector3(side * armLen * 0.48, 0.015, 0.04),
      new THREE.Vector3(side * armLen, 0.004, -0.045),
    ],
    isFalcon ? 0.028 : 0.02,
    isFalcon ? 0.01 : 0.008,
    covertMat,
    10,
    7
  );
  wing.add(arm);

  // Inner overlapping covert deck
  const covertGeo = createLoftedBodyGeometry(
    [
      { z: 0.055, y: 0, rx: 0.032, ry: 0.018 },
      { z: -0.01, y: 0.006, rx: 0.052, ry: 0.02 },
      { z: -0.085, y: -0.004, rx: 0.036, ry: 0.011 },
    ],
    10,
    6
  );
  const covertDeck = new THREE.Mesh(covertGeo, covertMat);
  covertDeck.position.set(side * (armLen * 0.42), 0.006, 0.0);
  covertDeck.rotation.y = side * -0.22;
  covertDeck.scale.set(isFalcon ? 1.55 : 1.1, 1, isFalcon ? 1.15 : 0.92);
  covertDeck.castShadow = true;
  wing.add(covertDeck);

  // Layered Secondary Flight Feathers (broad inner wing)
  const secCount = isFalcon ? 5 : 4;
  for (let i = 0; i < secCount; i++) {
    const t = i / Math.max(1, secCount - 1);
    const f = new THREE.Mesh(shared.secondaryFeatherGeo, covertMat);
    f.position.set(side * (0.045 + t * armLen * 0.56), 0.003 - i * 0.001, -0.02 + t * 0.02);
    f.rotation.y = side * (-0.08 - t * 0.25);
    const sc = isFalcon ? 1.12 - t * 0.08 : 0.85;
    f.scale.set(sc, 1, isFalcon ? 1.05 : 0.78);
    f.castShadow = true;
    wing.add(f);
  }

  // Swept Primary Flight Feathers (dramatic falcon/swallow scythe tips!)
  const priCount = isFalcon ? 6 : isSwallow ? 6 : 5;
  for (let i = 0; i < priCount; i++) {
    const t = i / Math.max(1, priCount - 1);
    const f = new THREE.Mesh(shared.primaryFeatherGeo, flightMat);
    f.position.set(
      side * (armLen * 0.56 + t * armLen * 0.48),
      0.008 - i * 0.0012,
      -0.01 - t * 0.032
    );
    const fanAngle = isFalcon
      ? -0.45 - t * 0.72
      : isSwallow
      ? -0.52 - t * 0.78
      : -0.35 - t * 0.6;
    f.rotation.y = side * fanAngle;
    f.rotation.z = side * (t * 0.06);
    const lenScale = isFalcon
      ? 0.92 + Math.sin(t * Math.PI) * 0.36
      : isSwallow
      ? 0.84 + t * 0.34
      : 0.72 + Math.sin(t * Math.PI) * 0.16;
    f.scale.set(isSwallow ? 0.72 : 0.95, 1, lenScale);
    f.castShadow = true;
    wing.add(f);
  }

  // Iconic crimson waxy drops on Waxwing wing tips
  if (isWaxwing && accentMat) {
    for (let i = 0; i < 3; i++) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), accentMat);
      drop.scale.set(0.65, 0.55, 1.55);
      drop.position.set(side * (0.145 + i * 0.032), 0.007, -0.07 - i * 0.015);
      wing.add(drop);
    }
  }

  return wing;
}

/* -------------------------------------------------------------------------- */
/*                         HERO SPECIES BUILDERS                              */
/* -------------------------------------------------------------------------- */

function buildDeerModel(
  a: Pick<ShivaAnimalState, 'id' | 'species' | 'name'>
): THREE.Group {
  const g = new THREE.Group();
  const isAltair = a.id === 'deer-1' || a.name.includes('Альтаир');
  const isVega = a.id === 'deer-2' || a.name.includes('Вега');

  const coatBase = isVega ? '#C98A4B' : isAltair ? '#7F4724' : '#715D4B';
  const coatStreak = isVega ? '#9F6128' : isAltair ? '#4F2811' : '#4C3D31';
  const coatHi = isVega ? '#E8B87E' : isAltair ? '#B37041' : '#9E886F';
  const coatPair = createFurTexturePair(coatBase, coatStreak, coatHi, {
    dorsalDarkHex: isVega ? '#7C471E' : isAltair ? '#381B0C' : '#3A2E24',
    spots: isVega ? { color: '#FFFBEB', count: 44, soft: true } : undefined,
    grizzleAmount: isAltair ? 0.08 : 0.05,
  });

  const coatMat = makeFurMaterial(coatPair, isVega ? '#FDE68A' : '#D6B692', {
    roughness: 0.86,
    bumpScale: 0.018,
    sheen: 0.68,
  });
  const creamMat = makeVelvetSolid(isVega ? '#FFF8E1' : '#F0E4CE', '#FFFFFF', 0.9);
  const maneMat = makeVelvetSolid(isAltair ? '#3B2112' : '#4E3B2C', '#9E7B5D', 0.94);
  const noseMat = makeWetKeratin('#121417', 0.16, 0.95);
  const hoofMat = makeWetKeratin('#1E242B', 0.34, 0.6);
  const innerEarMat = makeVelvetSolid('#E8A6A0', '#FAD4D0', 0.84);
  const antlerPair = createFurTexturePair('#DCD0B4', '#9A886A', '#F3EBDC');
  const antlerMat = new THREE.MeshPhysicalMaterial({
    map: antlerPair.map,
    bumpMap: antlerPair.bumpMap,
    bumpScale: 0.012,
    roughness: 0.48,
    metalness: 0.04,
    clearcoat: 0.18,
  });

  // Seamless anatomically sculpted torso (brisket -> barrel -> tucked waist -> muscular croup)
  const torsoGroup = new THREE.Group();
  const bodyGeo = createLoftedBodyGeometry(
    [
      { z: -0.49, y: 0.64, rx: 0.035, ry: 0.05, ridge: 0.0 },
      { z: -0.4, y: 0.69, rx: 0.165, ry: 0.185, ridge: 0.012, bellyFlat: 0.1 },
      { z: -0.24, y: 0.71, rx: isVega ? 0.19 : 0.21, ry: isVega ? 0.215 : 0.235, ridge: 0.016, bellyFlat: 0.16 },
      { z: -0.02, y: 0.68, rx: isVega ? 0.172 : 0.195, ry: isVega ? 0.19 : 0.215, ridge: 0.018, bellyFlat: 0.22 },
      { z: 0.18, y: 0.71, rx: isVega ? 0.185 : 0.222, ry: isVega ? 0.21 : 0.252, ridge: 0.038, bellyFlat: 0.18 },
      { z: 0.34, y: 0.74, rx: isVega ? 0.135 : 0.168, ry: isVega ? 0.165 : 0.198, ridge: 0.025, bellyFlat: 0.12 },
      { z: 0.41, y: 0.77, rx: 0.05, ry: 0.075 },
    ],
    22,
    20
  );
  const bodyMesh = new THREE.Mesh(bodyGeo, coatMat);
  bodyMesh.castShadow = true;
  torsoGroup.add(bodyMesh);

  // Sculpted ventral cream belly stripe & rump mirror
  const bellyMesh = new THREE.Mesh(
    createLoftedBodyGeometry(
      [
        { z: -0.34, y: 0.56, rx: 0.05, ry: 0.035 },
        { z: -0.08, y: 0.52, rx: 0.125, ry: 0.068 },
        { z: 0.19, y: 0.51, rx: 0.115, ry: 0.06 },
        { z: 0.32, y: 0.61, rx: 0.055, ry: 0.045 },
      ],
      12,
      10
    ),
    creamMat
  );
  torsoGroup.add(bellyMesh);

  const rumpPatch = new THREE.Mesh(new THREE.SphereGeometry(isVega ? 0.125 : 0.145, 12, 10), creamMat);
  rumpPatch.scale.set(0.95, 0.96, 0.54);
  rumpPatch.position.set(0, 0.67, -0.45);
  torsoGroup.add(rumpPatch);

  // Thick layered winter ruff/mane for Royal Stag Altair
  if (isAltair) {
    const maneGeo = createLoftedBodyGeometry(
      [
        { z: 0.12, y: 0.79, rx: 0.18, ry: 0.17, ridge: 0.04 },
        { z: 0.28, y: 0.85, rx: 0.205, ry: 0.22, ridge: 0.055 },
        { z: 0.41, y: 0.98, rx: 0.135, ry: 0.16, ridge: 0.035 },
        { z: 0.48, y: 1.07, rx: 0.06, ry: 0.075 },
      ],
      16,
      10
    );
    const mane = new THREE.Mesh(maneGeo, maneMat);
    mane.castShadow = true;
    torsoGroup.add(mane);
  }
  g.add(torsoGroup);

  // Graceful arched neck pivot with sculpted throat & seamless head
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.75, 0.27);

  const neckGeo = createLoftedBodyGeometry(
    [
      { z: -0.02, y: -0.02, rx: isVega ? 0.115 : 0.142, ry: isVega ? 0.145 : 0.175, ridge: 0.02 },
      { z: 0.08, y: 0.14, rx: isVega ? 0.088 : 0.108, ry: isVega ? 0.115 : 0.135, ridge: 0.018 },
      { z: 0.16, y: 0.31, rx: isVega ? 0.072 : 0.086, ry: isVega ? 0.088 : 0.102, ridge: 0.012 },
      { z: 0.21, y: 0.43, rx: isVega ? 0.062 : 0.075, ry: isVega ? 0.072 : 0.082 },
    ],
    16,
    12
  );
  const neck = new THREE.Mesh(neckGeo, coatMat);
  neck.castShadow = true;
  neckPivot.add(neck);

  // White throat patch
  const throat = new THREE.Mesh(
    createLoftedBodyGeometry(
      [
        { z: 0.05, y: 0.01, rx: 0.065, ry: 0.05 },
        { z: 0.16, y: 0.22, rx: 0.056, ry: 0.05 },
        { z: 0.22, y: 0.38, rx: 0.044, ry: 0.036 },
      ],
      10,
      8
    ),
    creamMat
  );
  neckPivot.add(throat);

  // Sculpted deer head (cranium -> cheek plane -> slender nasal bridge -> wet black nose)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.45, 0.22);

  const headGeo = createLoftedBodyGeometry(
    [
      { z: -0.09, y: 0.01, rx: 0.068, ry: 0.072 },
      { z: -0.01, y: 0.03, rx: isVega ? 0.094 : 0.105, ry: isVega ? 0.092 : 0.1, ridge: 0.012 },
      { z: 0.085, y: 0.005, rx: isVega ? 0.068 : 0.076, ry: 0.068, bellyFlat: 0.25 },
      { z: 0.185, y: -0.042, rx: 0.045, ry: 0.046, bellyFlat: 0.22 },
      { z: 0.265, y: -0.062, rx: 0.034, ry: 0.032 },
      { z: 0.295, y: -0.064, rx: 0.018, ry: 0.016 },
    ],
    16,
    12
  );
  const headMesh = new THREE.Mesh(headGeo, coatMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Cream lower jaw & dark wet rhinarium nose pad
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), creamMat);
  chin.scale.set(0.95, 0.68, 1.35);
  chin.position.set(0, -0.082, 0.215);
  headGroup.add(chin);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), noseMat);
  nose.scale.set(1.15, 0.86, 0.85);
  nose.position.set(0, -0.052, 0.285);
  headGroup.add(nose);

  // Delicate eyes with eyelid rim & warm chestnut iris
  const ears: THREE.Object3D[] = [];
  [-1, 1].forEach((sx) => {
    addLifelikeEye(headGroup, sx * 0.07, 0.034, 0.072, 0.02, '#3B1F0F', maneMat, sx as -1 | 1);

    // Sculpted cupped leaf-shaped deer ears
    const earPivot = new THREE.Group();
    earPivot.position.set(sx * 0.078, 0.088, -0.045);
    const earScale = isVega ? 1.18 : 1.0;
    const earGeo = createLoftedBodyGeometry(
      [
        { z: 0, y: 0, rx: 0.024 * earScale, ry: 0.018 * earScale },
        { z: -0.012, y: 0.065 * earScale, rx: 0.046 * earScale, ry: 0.016 * earScale },
        { z: -0.02, y: 0.135 * earScale, rx: 0.032 * earScale, ry: 0.011 * earScale },
        { z: -0.022, y: 0.175 * earScale, rx: 0.008 * earScale, ry: 0.005 * earScale },
      ],
      10,
      8
    );
    const earOuter = new THREE.Mesh(earGeo, coatMat);
    earOuter.castShadow = true;
    const earInner = new THREE.Mesh(new THREE.CapsuleGeometry(0.02 * earScale, 0.075 * earScale, 4, 8), innerEarMat);
    earInner.scale.set(0.85, 1, 0.24);
    earInner.position.set(0, 0.085 * earScale, 0.004);
    earPivot.add(earOuter, earInner);
    earPivot.rotation.z = sx * -0.58;
    earPivot.rotation.x = -0.22;
    earPivot.rotation.y = sx * 0.24;
    headGroup.add(earPivot);
    ears.push(earPivot);
  });

  // Pearled pedicle burrs + curved multi-tine antlers (Altair: royal 5-tine, Kedr: 3-tine, Vega: doe)
  if (!isVega) {
    [-1, 1].forEach((sx) => {
      const root = new THREE.Group();
      root.position.set(sx * 0.055, 0.098, -0.018);

      // Coronet burr ring
      const burr = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.008, 6, 10), antlerMat);
      burr.rotation.x = Math.PI / 2;
      root.add(burr);

      root.add(
        createTaperedTubeMesh(
          isAltair
            ? [
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(sx * 0.09, 0.14, -0.05),
                new THREE.Vector3(sx * 0.22, 0.3, -0.14),
                new THREE.Vector3(sx * 0.29, 0.44, -0.08),
                new THREE.Vector3(sx * 0.23, 0.56, 0.02),
              ]
            : [
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(sx * 0.068, 0.12, -0.03),
                new THREE.Vector3(sx * 0.14, 0.26, -0.06),
              ],
          isAltair ? 0.024 : 0.018,
          0.004,
          antlerMat,
          16,
          8
        )
      );
      // Brow tine
      root.add(
        createTaperedTubeMesh(
          [
            new THREE.Vector3(sx * 0.04, 0.06, -0.02),
            new THREE.Vector3(sx * 0.095, 0.14, 0.09),
            new THREE.Vector3(sx * 0.08, 0.22, 0.16),
          ],
          0.014,
          0.003,
          antlerMat
        )
      );
      // Trez / mid tine
      root.add(
        createTaperedTubeMesh(
          [
            new THREE.Vector3(sx * 0.13, 0.19, -0.07),
            new THREE.Vector3(sx * 0.19, 0.28, 0.02),
            new THREE.Vector3(sx * 0.17, 0.35, 0.07),
          ],
          0.013,
          0.003,
          antlerMat
        )
      );
      if (isAltair) {
        // Crown forks
        root.add(
          createTaperedTubeMesh(
            [
              new THREE.Vector3(sx * 0.25, 0.35, -0.11),
              new THREE.Vector3(sx * 0.36, 0.45, -0.16),
              new THREE.Vector3(sx * 0.39, 0.54, -0.12),
            ],
            0.012,
            0.003,
            antlerMat
          )
        );
        root.add(
          createTaperedTubeMesh(
            [
              new THREE.Vector3(sx * 0.27, 0.4, -0.09),
              new THREE.Vector3(sx * 0.34, 0.52, -0.01),
            ],
            0.011,
            0.003,
            antlerMat
          )
        );
      }
      headGroup.add(root);
    });
  }

  neckPivot.add(headGroup);
  g.add(neckPivot);

  // Leaf-shaped deer tail
  const tail = new THREE.Mesh(
    createLoftedBodyGeometry(
      [
        { z: 0, y: 0, rx: 0.048, ry: 0.028 },
        { z: -0.075, y: -0.045, rx: 0.056, ry: 0.022 },
        { z: -0.155, y: -0.125, rx: 0.016, ry: 0.01 },
      ],
      10,
      8
    ),
    creamMat
  );
  tail.position.set(0, 0.72, -0.45);
  g.add(tail);

  // 4 Anatomically angled legs (scapula/thigh -> elbow/stifle -> cannon bone -> fetlock -> cloven hoof)
  const deerLegs: THREE.Object3D[] = [];
  [-1, 1].forEach((sx) => {
    // Front pair (index 0, 2)
    const frontPivot = new THREE.Group();
    frontPivot.position.set(sx * 0.125, 0.62, 0.24);
    const fUpper = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, 0.04, 0.01),
        new THREE.Vector3(0, -0.16, -0.03),
        new THREE.Vector3(0, -0.29, 0.005),
      ],
      0.068,
      0.032,
      coatMat,
      10,
      8
    );
    const fKnee = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), coatMat);
    fKnee.position.set(0, -0.29, 0.005);
    const fLowerPivot = new THREE.Group();
    fLowerPivot.position.set(0, -0.29, 0.005);
    const fCannon = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -0.26, -0.005),
        new THREE.Vector3(0, -0.31, 0.015),
      ],
      0.028,
      0.02,
      coatMat,
      8,
      8
    );
    const fHoofL = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.021, 0.044, 6), hoofMat);
    fHoofL.position.set(-0.013, -0.312, 0.024);
    const fHoofR = fHoofL.clone();
    fHoofR.position.x = 0.013;
    fLowerPivot.add(fCannon, fHoofL, fHoofR);
    frontPivot.add(fUpper, fKnee, fLowerPivot);
    frontPivot.userData.lowerPivot = fLowerPivot;
    g.add(frontPivot);

    // Hind pair with athletic backward hock angle
    const hindPivot = new THREE.Group();
    hindPivot.position.set(sx * 0.132, 0.65, -0.27);
    const hUpper = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, 0.05, 0.02),
        new THREE.Vector3(0, -0.17, 0.045),
        new THREE.Vector3(0, -0.32, -0.068),
      ],
      0.088,
      0.034,
      coatMat,
      10,
      8
    );
    const hHock = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), coatMat);
    hHock.position.set(0, -0.32, -0.068);
    const hLowerPivot = new THREE.Group();
    hLowerPivot.position.set(0, -0.32, -0.068);
    const hCannon = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -0.27, 0.02),
        new THREE.Vector3(0, -0.32, 0.05),
      ],
      0.03,
      0.02,
      coatMat,
      8,
      8
    );
    const hHoofL = fHoofL.clone();
    hHoofL.position.set(-0.013, -0.322, 0.058);
    const hHoofR = fHoofR.clone();
    hHoofR.position.set(0.013, -0.322, 0.058);
    hLowerPivot.add(hCannon, hHoofL, hHoofR);
    hindPivot.add(hUpper, hHock, hLowerPivot);
    hindPivot.userData.lowerPivot = hLowerPivot;
    g.add(hindPivot);

    deerLegs.push(hindPivot, frontPivot);
  });

  // Ground flush on Y = 0
  const box = new THREE.Box3().setFromObject(g);
  g.children.forEach((ch) => {
    ch.position.y -= box.min.y;
  });

  g.scale.setScalar(isAltair ? 1.08 : isVega ? 0.94 : 1.0);
  g.userData.legs = deerLegs;
  g.userData.neckPivot = neckPivot;
  g.userData.head = headGroup;
  g.userData.ears = ears;
  g.userData.tail = tail;
  g.userData.torso = torsoGroup;
  return g;
}

function buildHareModel(
  a: Pick<ShivaAnimalState, 'id' | 'species' | 'name'>
): THREE.Group {
  const g = new THREE.Group();
  const isIskra = a.id === 'hare-2' || a.name.includes('Искра');
  const isSnezhok = a.id === 'hare-3' || a.name.includes('Снежок');
  const baseHex = isIskra ? '#C67B42' : isSnezhok ? '#DCE7F4' : '#F8FAFC';
  const streakHex = isIskra ? '#824319' : isSnezhok ? '#8EA2B8' : '#C5D1DF';

  const furPair = createFurTexturePair(baseHex, streakHex, '#FFFFFF', {
    dorsalDarkHex: isIskra ? '#6E3310' : isSnezhok ? '#6E829C' : '#BAC7D6',
    grizzleAmount: isIskra ? 0.12 : 0.04,
  });
  const furMat = makeFurMaterial(furPair, isIskra ? '#FCD34D' : '#FFFFFF', {
    roughness: 0.92,
    bumpScale: 0.014,
    sheen: 0.8,
  });
  const creamMat = makeVelvetSolid('#FFFFFF', '#FFFFFF', 0.92);
  const tipMat = makeVelvetSolid('#0F172A', '#334155', 0.78);
  const noseMat = makeWetKeratin('#F472B6', 0.28, 0.72);
  const innerEarMat = makeVelvetSolid('#F5B7B1', '#FADBD8', 0.82);

  // Arched crouching lagomorph spine (tucked chest curving into muscular haunches)
  const torso = new THREE.Group();
  const bodyGeo = createLoftedBodyGeometry(
    [
      { z: -0.31, y: 0.18, rx: 0.05, ry: 0.055 },
      { z: -0.2, y: 0.25, rx: 0.165, ry: 0.168, ridge: 0.018, bellyFlat: 0.28 },
      { z: -0.02, y: 0.24, rx: 0.158, ry: 0.155, ridge: 0.014, bellyFlat: 0.34 },
      { z: 0.14, y: 0.22, rx: 0.125, ry: 0.125, bellyFlat: 0.25 },
      { z: 0.22, y: 0.24, rx: 0.068, ry: 0.072 },
    ],
    20,
    14
  );
  const body = new THREE.Mesh(bodyGeo, furMat);
  body.castShadow = true;
  torso.add(body);

  const fluffyChest = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), creamMat);
  fluffyChest.scale.set(0.95, 0.88, 0.95);
  fluffyChest.position.set(0, 0.21, 0.16);
  torso.add(fluffyChest);
  g.add(torso);

  // Sculpted rabbit head with curved Roman nose profile + split lip + whiskers
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.34, 0.215);
  const headGeo = createLoftedBodyGeometry(
    [
      { z: -0.095, y: 0.0, rx: 0.068, ry: 0.068 },
      { z: -0.01, y: 0.02, rx: 0.105, ry: 0.098 },
      { z: 0.075, y: 0.005, rx: 0.088, ry: 0.078, bellyFlat: 0.2 },
      { z: 0.135, y: -0.016, rx: 0.044, ry: 0.038 },
      { z: 0.158, y: -0.02, rx: 0.016, ry: 0.014 },
    ],
    18,
    12
  );
  const headMesh = new THREE.Mesh(headGeo, furMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  [-0.056, 0.056].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), creamMat);
    cheek.scale.set(0.9, 0.78, 1.08);
    cheek.position.set(cx, -0.026, 0.048);
    headGroup.add(cheek);
  });

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), noseMat);
  nose.scale.set(1.18, 0.85, 0.85);
  nose.position.set(0, -0.012, 0.15);
  headGroup.add(nose);

  // Delicate translucent whiskers
  const whiskerMat = new THREE.MeshBasicMaterial({ color: '#E2E8F0', transparent: true, opacity: 0.7 });
  [-1, 1].forEach((sx) => {
    for (let i = 0; i < 3; i++) {
      const w = createTaperedTubeMesh(
        [
          new THREE.Vector3(sx * 0.03, -0.022 + i * 0.007, 0.115),
          new THREE.Vector3(sx * 0.11, -0.028 + i * 0.014, 0.095),
          new THREE.Vector3(sx * 0.165, -0.04 + i * 0.018, 0.068),
        ],
        0.0022,
        0.0008,
        whiskerMat,
        6,
        4
      );
      w.castShadow = false;
      headGroup.add(w);
    }
  });

  const ears: THREE.Object3D[] = [];
  [-1, 1].forEach((sx) => {
    addLifelikeEye(
      headGroup,
      sx * 0.072,
      0.028,
      0.058,
      0.019,
      isIskra ? '#92400E' : '#1E293B',
      furMat,
      sx as -1 | 1
    );
    // Spoon-shaped cupped lagomorph ear with dark alpine tip
    const earPivot = new THREE.Group();
    earPivot.position.set(sx * 0.05, 0.088, -0.035);
    const earGeo = createLoftedBodyGeometry(
      [
        { z: 0, y: 0, rx: 0.02, ry: 0.016 },
        { z: -0.01, y: 0.075, rx: 0.038, ry: 0.014 },
        { z: -0.018, y: 0.16, rx: 0.034, ry: 0.011 },
        { z: -0.015, y: 0.215, rx: 0.015, ry: 0.007 },
      ],
      12,
      8
    );
    const earOuter = new THREE.Mesh(earGeo, furMat);
    earOuter.castShadow = true;
    const earInner = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.115, 4, 8), innerEarMat);
    earInner.scale.set(0.88, 1, 0.22);
    earInner.position.set(0, 0.1, 0.006);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), tipMat);
    tip.scale.set(0.85, 1.35, 0.44);
    tip.position.set(0, 0.204, -0.014);
    earPivot.add(earOuter, earInner, tip);
    earPivot.rotation.x = -0.24;
    earPivot.rotation.z = sx * -0.18;
    headGroup.add(earPivot);
    ears.push(earPivot);
  });
  g.add(headGroup);

  // Fluffy multi-tuft cotton tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.2, -0.31);
  [
    [0, 0, 0, 0.068],
    [0.028, 0.022, -0.02, 0.044],
    [-0.028, 0.02, -0.018, 0.042],
    [0, -0.022, -0.024, 0.04],
  ].forEach(([tx, ty, tz, r]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), creamMat);
    puff.position.set(tx, ty, tz);
    tailGroup.add(puff);
  });
  g.add(tailGroup);

  // Powerful Z-folded hind spring legs + slender forelegs with articulated paws
  const hareLegs: THREE.Object3D[] = [];
  [-1, 1].forEach((sx) => {
    const hind = new THREE.Group();
    hind.position.set(sx * 0.105, 0.18, -0.14);
    const thigh = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, 0.02, 0.02),
        new THREE.Vector3(0, -0.08, -0.07),
        new THREE.Vector3(0, -0.145, -0.03),
      ],
      0.072,
      0.032,
      furMat,
      10,
      8
    );
    const foot = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, -0.145, -0.055),
        new THREE.Vector3(0, -0.15, 0.045),
        new THREE.Vector3(0, -0.148, 0.12),
      ],
      0.038,
      0.024,
      creamMat,
      8,
      8
    );
    hind.add(thigh, foot);
    g.add(hind);
    hareLegs.push(hind);

    const fore = new THREE.Group();
    fore.position.set(sx * 0.072, 0.15, 0.16);
    const arm = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, 0.02, -0.01),
        new THREE.Vector3(0, -0.11, 0.01),
        new THREE.Vector3(0, -0.125, 0.05),
      ],
      0.03,
      0.02,
      furMat,
      8,
      8
    );
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), creamMat);
    paw.scale.set(0.95, 0.55, 1.3);
    paw.position.set(0, -0.132, 0.055);
    fore.add(arm, paw);
    g.add(fore);
    hareLegs.push(fore);
  });

  const box = new THREE.Box3().setFromObject(g);
  g.children.forEach((ch) => {
    ch.position.y -= box.min.y;
  });

  g.userData.legs = hareLegs;
  g.userData.head = headGroup;
  g.userData.ears = ears;
  g.userData.tail = tailGroup;
  g.userData.torso = torso;
  return g;
}

function buildBirdModel(
  a: Pick<ShivaAnimalState, 'id' | 'species' | 'name'>,
  shared: SharedWildlifeGeometries
): THREE.Group {
  const g = new THREE.Group();
  const isFalcon = a.id === 'bird-1' || a.name.includes('Сокол');
  const isWaxwing = a.id === 'bird-2' || a.name.includes('Свиристель');
  const isSwallow = a.id === 'bird-3' || a.name.includes('Ласточка');
  const isTit = a.id === 'bird-4' || a.name.includes('Синица');

  const backHex = isFalcon ? '#374151' : isWaxwing ? '#B48879' : isSwallow ? '#1D4ED8' : '#4D7C0F';
  const backBarbHex = isFalcon ? '#111827' : isWaxwing ? '#7C574B' : isSwallow ? '#0F172A' : '#365314';
  const breastHex = isFalcon ? '#F8FAFC' : isWaxwing ? '#ECD0C0' : isSwallow ? '#F8FAFC' : '#FACC15';

  const backPair = createFeatherPlumagePair(backHex, backBarbHex);
  const backMat = new THREE.MeshPhysicalMaterial({
    map: backPair.map,
    bumpMap: backPair.bumpMap,
    bumpScale: 0.014,
    roughness: isSwallow ? 0.36 : 0.56,
    metalness: isSwallow ? 0.32 : 0.08,
    iridescence: isSwallow ? 0.85 : isTit ? 0.25 : 0.0,
    iridescenceIOR: 1.42,
    sheen: 0.55,
    sheenColor: new THREE.Color(isSwallow ? '#60A5FA' : isFalcon ? '#CBD5E1' : '#FDE68A'),
  });

  const breastPair = isFalcon
    ? createFeatherPlumagePair(breastHex, '#94A3B8', '#334155')
    : createFeatherPlumagePair(breastHex, isTit ? '#CA8A04' : '#94A3B8');
  const breastMat = new THREE.MeshPhysicalMaterial({
    map: breastPair.map,
    bumpMap: breastPair.bumpMap,
    bumpScale: 0.01,
    roughness: 0.66,
    sheen: 0.65,
    sheenColor: new THREE.Color('#FFFFFF'),
  });

  const flightMat = new THREE.MeshPhysicalMaterial({
    color: isFalcon ? '#1E293B' : isSwallow ? '#0F172A' : isWaxwing ? '#3E2E2B' : '#1E293B',
    roughness: 0.48,
    metalness: isSwallow ? 0.22 : 0.06,
    sheen: 0.4,
    sheenColor: new THREE.Color('#94A3B8'),
  });

  const beakMat = makeWetKeratin(isFalcon ? '#F59E0B' : '#1F2937', 0.24, 0.78);
  const blackMat = makeVelvetSolid('#0F172A', '#334155', 0.74);
  const talonMat = makeWetKeratin(isFalcon ? '#EAB308' : '#374151', 0.32, 0.55);

  const bodyScale = isFalcon ? 1.28 : isTit ? 0.9 : 1.0;

  // Seamless aerodynamic avian teardrop torso
  const torso = new THREE.Group();
  const bodyGeo = createLoftedBodyGeometry(
    [
      { z: -0.2, y: 0.012, rx: 0.022, ry: 0.02 },
      { z: -0.1, y: 0.01, rx: 0.068, ry: 0.058 },
      { z: 0.0, y: 0.0, rx: 0.095, ry: isSwallow ? 0.072 : 0.086, ridge: 0.012 },
      { z: 0.1, y: 0.022, rx: 0.078, ry: 0.072 },
      { z: 0.165, y: 0.048, rx: 0.046, ry: 0.045 },
    ],
    18,
    14
  );
  const body = new THREE.Mesh(bodyGeo, backMat);
  body.castShadow = true;
  torso.add(body);

  // Sculpted pale/barred breast shell
  const breast = new THREE.Mesh(
    createLoftedBodyGeometry(
      [
        { z: -0.11, y: -0.018, rx: 0.042, ry: 0.028 },
        { z: 0.01, y: -0.036, rx: 0.079, ry: 0.058 },
        { z: 0.11, y: -0.008, rx: 0.064, ry: 0.048 },
      ],
      14,
      10
    ),
    breastMat
  );
  torso.add(breast);

  // Iconic Great Tit black vertical cravat tie
  if (isTit) {
    const tie = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, 0.005, 0.155),
        new THREE.Vector3(0, -0.052, 0.07),
        new THREE.Vector3(0, -0.068, -0.04),
      ],
      0.018,
      0.009,
      blackMat,
      8,
      6
    );
    torso.add(tie);
  }
  g.add(torso);

  // Articulated sleek bird head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.058, 0.158);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), isTit ? blackMat : backMat);
  skull.scale.set(0.92, 0.88, 1.18);
  skull.castShadow = true;
  headGroup.add(skull);

  if (isTit) {
    [-1, 1].forEach((sx) => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), makeVelvetSolid('#FFFFFF', '#FFFFFF', 0.8));
      cheek.scale.set(0.6, 0.72, 0.94);
      cheek.position.set(sx * 0.044, -0.008, 0.02);
      headGroup.add(cheek);
    });
  }

  if (isSwallow) {
    const throat = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), makeVelvetSolid('#9A3412', '#F97316', 0.72));
    throat.scale.set(0.95, 0.75, 1.05);
    throat.position.set(0, -0.028, 0.04);
    headGroup.add(throat);
    const brow = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), makeVelvetSolid('#9A3412', '#F97316', 0.72));
    brow.scale.set(1.1, 0.55, 0.7);
    brow.position.set(0, 0.015, 0.06);
    headGroup.add(brow);
  }

  if (isWaxwing) {
    // Swept multi-feather silk crest
    for (let i = 0; i < 3; i++) {
      const plume = createTaperedTubeMesh(
        [
          new THREE.Vector3(0, 0.046, 0.01 - i * 0.012),
          new THREE.Vector3(0, 0.088 - i * 0.006, -0.048 - i * 0.012),
          new THREE.Vector3(0, 0.112 - i * 0.012, -0.105 - i * 0.016),
        ],
        0.018 - i * 0.003,
        0.003,
        backMat,
        8,
        6
      );
      headGroup.add(plume);
    }
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.026, 0.065), blackMat);
    mask.position.set(0, 0.01, 0.04);
    headGroup.add(mask);
  }

  if (isFalcon) {
    // Dark malar "mustache" stripes + yellow cere ring
    [-1, 1].forEach((sx) => {
      const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.032, 4, 6), blackMat);
      stripe.position.set(sx * 0.042, -0.018, 0.046);
      stripe.rotation.z = sx * -0.22;
      headGroup.add(stripe);
    });
    const cere = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), talonMat);
    cere.scale.set(1.0, 0.85, 0.72);
    cere.position.set(0, -0.004, 0.072);
    headGroup.add(cere);
  }

  // Curved beak (raptor hook for Falcon!)
  const beak = isFalcon
    ? createTaperedTubeMesh(
        [
          new THREE.Vector3(0, -0.002, 0.068),
          new THREE.Vector3(0, -0.004, 0.112),
          new THREE.Vector3(0, -0.034, 0.132),
        ],
        0.022,
        0.003,
        blackMat,
        8,
        6
      )
    : createTaperedTubeMesh(
        [
          new THREE.Vector3(0, -0.004, 0.066),
          new THREE.Vector3(0, -0.008, 0.128),
        ],
        0.016,
        0.002,
        beakMat,
        6,
        6
      );
  headGroup.add(beak);

  [-1, 1].forEach((sx) => {
    addLifelikeEye(
      headGroup,
      sx * 0.048,
      0.014,
      0.036,
      isFalcon ? 0.015 : 0.012,
      isFalcon ? '#F59E0B' : '#1E293B',
      isTit ? blackMat : backMat,
      sx as -1 | 1
    );
  });
  g.add(headGroup);

  // Feathered legs + grasping 3-front / 1-rear talons tucked cleanly underneath
  [-1, 1].forEach((sx) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.036, -0.05, -0.02);
    const thigh = createTaperedTubeMesh(
      [new THREE.Vector3(0, 0.015, 0), new THREE.Vector3(0, -0.045, -0.015)],
      0.018,
      0.009,
      backMat,
      6,
      6
    );
    const tarsus = createTaperedTubeMesh(
      [new THREE.Vector3(0, -0.04, -0.012), new THREE.Vector3(0, -0.092, -0.024)],
      0.007,
      0.0055,
      talonMat,
      6,
      6
    );
    leg.add(thigh, tarsus);
    [-0.014, 0, 0.014].forEach((tx) => {
      const toe = createTaperedTubeMesh(
        [
          new THREE.Vector3(0, -0.09, -0.022),
          new THREE.Vector3(tx, -0.1, 0.012),
          new THREE.Vector3(tx * 1.15, -0.114, 0.022),
        ],
        0.004,
        0.001,
        talonMat,
        5,
        4
      );
      leg.add(toe);
    });
    g.add(leg);
  });

  // Layered multi-feather tails per species
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.008, -0.175);
  if (isSwallow) {
    // Deep dramatic swallow scissor streamers + central feathers
    [-1, 1].forEach((sx) => {
      const outer = new THREE.Mesh(shared.tailFeatherGeo, flightMat);
      outer.rotation.y = sx * -0.22;
      outer.scale.set(0.75, 1, 1.55);
      outer.position.set(sx * 0.024, 0.002, 0);
      tailGroup.add(outer);

      const mid = new THREE.Mesh(shared.tailFeatherGeo, backMat);
      mid.rotation.y = sx * -0.11;
      mid.scale.set(0.75, 1, 0.85);
      mid.position.set(sx * 0.01, 0.0, 0);
      tailGroup.add(mid);
    });
  } else {
    const count = isFalcon ? 7 : 5;
    const yellowMat = isWaxwing ? new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.45 }) : null;
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1) - 0.5;
      const f = new THREE.Mesh(shared.tailFeatherGeo, i % 2 === 0 ? backMat : flightMat);
      f.rotation.y = -u * (isFalcon ? 0.62 : 0.45);
      f.position.set(u * 0.04, 0.002 - Math.abs(u) * 0.003, 0);
      const len = isFalcon ? 1.16 - Math.abs(u) * 0.24 : 0.92;
      f.scale.set(isFalcon ? 1.05 : 0.85, 1, len);
      f.castShadow = true;
      tailGroup.add(f);
      if (isWaxwing && yellowMat) {
        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.032), yellowMat);
        tip.position.set(0, 0.002, -0.195);
        f.add(tip);
      }
    }
  }
  g.add(tailGroup);

  // Articulated multi-feather wings
  const redDotMat = isWaxwing ? makeWetKeratin('#E11D48', 0.25, 0.9) : undefined;
  const wingL = buildMultiFeatherWing(-1, isFalcon, isSwallow, isWaxwing, backMat, flightMat, redDotMat, shared);
  wingL.position.set(-0.072, 0.028, 0.035);
  const wingR = buildMultiFeatherWing(1, isFalcon, isSwallow, isWaxwing, backMat, flightMat, redDotMat, shared);
  wingR.position.set(0.072, 0.028, 0.035);
  g.add(wingL, wingR);

  g.scale.setScalar(bodyScale);
  g.userData.wings = [wingL, wingR];
  g.userData.head = headGroup;
  g.userData.tail = tailGroup;
  g.userData.torso = torso;
  return g;
}

function buildWolfModel(
  a: Pick<ShivaAnimalState, 'id' | 'species' | 'name'>
): THREE.Group {
  const g = new THREE.Group();
  const isRidgeWolf = a.id === 'wolf-2' || a.name.includes('Хребта');
  const baseHex = isRidgeWolf ? '#384556' : '#6F7D8E';
  const streakHex = isRidgeWolf ? '#141C28' : '#2C3745';
  const hiHex = isRidgeWolf ? '#9BA7B6' : '#E5EAF0';

  const wolfPair = createFurTexturePair(baseHex, streakHex, hiHex, {
    dorsalDarkHex: isRidgeWolf ? '#0D131C' : '#1E293B',
    grizzleAmount: 0.16,
  });
  const wolfMat = makeFurMaterial(wolfPair, isRidgeWolf ? '#CBD5E1' : '#F1F5F9', {
    roughness: 0.88,
    bumpScale: 0.02,
    sheen: 0.72,
  });
  const ruffMat = makeVelvetSolid(isRidgeWolf ? '#A98860' : '#E5EAF0', '#FFFFFF', 0.9);
  const saddleMat = makeVelvetSolid(isRidgeWolf ? '#0F172A' : '#1F2937', '#64748B', 0.88);
  const noseMat = makeWetKeratin('#0F172A', 0.14, 0.96);
  const innerEarMat = makeVelvetSolid(isRidgeWolf ? '#7C6855' : '#B8C2CC', '#F1F5F9', 0.88);

  // Seamless lupine wedge torso (broad deep chest -> tucked athletic waist -> sloping haunches)
  const torso = new THREE.Group();
  const bodyGeo = createLoftedBodyGeometry(
    [
      { z: -0.46, y: 0.52, rx: 0.04, ry: 0.05 },
      { z: -0.35, y: 0.55, rx: 0.165, ry: 0.162, ridge: 0.014, bellyFlat: 0.12 },
      { z: -0.15, y: 0.56, rx: 0.145, ry: 0.142, ridge: 0.018, bellyFlat: 0.36 },
      { z: 0.08, y: 0.59, rx: 0.188, ry: 0.21, ridge: 0.036, bellyFlat: 0.24 },
      { z: 0.26, y: 0.62, rx: 0.205, ry: 0.228, ridge: 0.044, bellyFlat: 0.14 },
      { z: 0.39, y: 0.66, rx: 0.135, ry: 0.148, ridge: 0.02 },
    ],
    22,
    18
  );
  const bodyMesh = new THREE.Mesh(bodyGeo, wolfMat);
  bodyMesh.castShadow = true;
  torso.add(bodyMesh);

  // Dark dorsal mantle / saddle fur
  const saddle = new THREE.Mesh(
    createLoftedBodyGeometry(
      [
        { z: -0.36, y: 0.64, rx: 0.11, ry: 0.06 },
        { z: -0.08, y: 0.67, rx: 0.13, ry: 0.065, ridge: 0.025 },
        { z: 0.22, y: 0.72, rx: 0.145, ry: 0.075, ridge: 0.03 },
      ],
      14,
      10
    ),
    saddleMat
  );
  torso.add(saddle);

  // Multi-layered neck ruff / hackles
  const ruffGroup = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    const tuft = createTaperedTubeMesh(
      [
        new THREE.Vector3(Math.sin(angle) * 0.14, 0.63 + Math.cos(angle) * 0.14, 0.32),
        new THREE.Vector3(Math.sin(angle) * 0.195, 0.59 + Math.cos(angle) * 0.16, 0.21),
      ],
      0.064,
      0.015,
      ruffMat,
      6,
      6
    );
    ruffGroup.add(tuft);
  }
  torso.add(ruffGroup);
  g.add(torso);

  // Sculpted angular wolf skull with brow ridge, cheek hackles, muzzle bridge & jaw
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0.42);
  const headGeo = createLoftedBodyGeometry(
    [
      { z: -0.1, y: 0.0, rx: 0.095, ry: 0.095 },
      { z: 0.0, y: 0.02, rx: 0.135, ry: 0.122, ridge: 0.018 },
      { z: 0.095, y: 0.005, rx: 0.088, ry: 0.076, bellyFlat: 0.25 },
      { z: 0.21, y: -0.025, rx: 0.052, ry: 0.048, bellyFlat: 0.32 },
      { z: isRidgeWolf ? 0.295 : 0.275, y: -0.032, rx: 0.03, ry: 0.028 },
    ],
    18,
    12
  );
  const headMesh = new THREE.Mesh(headGeo, wolfMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Pale muzzle underside & dark lip line + glossy wet nose
  const jaw = createTaperedTubeMesh(
    [
      new THREE.Vector3(0, -0.048, 0.06),
      new THREE.Vector3(0, -0.056, isRidgeWolf ? 0.265 : 0.245),
    ],
    0.046,
    0.022,
    ruffMat,
    8,
    8
  );
  headGroup.add(jaw);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), noseMat);
  nose.scale.set(1.22, 0.85, 0.85);
  nose.position.set(0, -0.022, isRidgeWolf ? 0.29 : 0.27);
  headGroup.add(nose);

  // Flared cheek fur ruffs
  [-1, 1].forEach((sx) => {
    for (let i = 0; i < 2; i++) {
      const cheekTuft = createTaperedTubeMesh(
        [
          new THREE.Vector3(sx * 0.09, -0.01 - i * 0.025, 0.02),
          new THREE.Vector3(sx * (0.16 - i * 0.015), -0.035 - i * 0.02, -0.055),
        ],
        0.038,
        0.008,
        ruffMat,
        6,
        6
      );
      headGroup.add(cheekTuft);
    }
  });

  // Amber eyes under intense angular brows + alert pointed wolf ears
  const ears: THREE.Object3D[] = [];
  [-1, 1].forEach((sx) => {
    addLifelikeEye(headGroup, sx * 0.064, 0.036, 0.092, 0.02, '#F59E0B', saddleMat, sx as -1 | 1);
    const earPivot = new THREE.Group();
    earPivot.position.set(sx * 0.088, 0.11, -0.025);
    const earOuter = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, -0.01, 0),
        new THREE.Vector3(sx * 0.02, 0.085, 0.005),
        new THREE.Vector3(sx * 0.032, 0.145, 0.0),
      ],
      0.044,
      0.006,
      wolfMat,
      8,
      6
    );
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 6), innerEarMat);
    earInner.position.set(sx * 0.014, 0.062, 0.018);
    earInner.rotation.z = sx * -0.18;
    earPivot.add(earOuter, earInner);
    headGroup.add(earPivot);
    ears.push(earPivot);
  });
  g.add(headGroup);

  // Sculpted sweeping bushy brush tail (dark dorsal ridge + pale tip)
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.54, -0.42);
  const tailMesh = createTaperedTubeMesh(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.09, -0.18),
      new THREE.Vector3(0, -0.22, -0.34),
      new THREE.Vector3(0, -0.31, -0.46),
    ],
    0.068,
    0.022,
    wolfMat,
    12,
    10,
    0.42
  );
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), ruffMat);
  tailTip.scale.set(0.85, 0.85, 1.35);
  tailTip.position.set(0, -0.31, -0.46);
  tailGroup.add(tailMesh, tailTip);
  g.add(tailGroup);

  // Anatomically bent digitigrade legs with 4-toed dark paws
  const legMat = isRidgeWolf ? ruffMat : wolfMat;
  const wolfLegs: THREE.Object3D[] = [];
  [-1, 1].forEach((sx) => {
    const front = new THREE.Group();
    front.position.set(sx * 0.132, 0.52, 0.27);
    const fUpper = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, 0.04, 0),
        new THREE.Vector3(0, -0.18, -0.035),
        new THREE.Vector3(0, -0.27, -0.01),
      ],
      0.068,
      0.036,
      wolfMat,
      10,
      8
    );
    const fLower = new THREE.Group();
    fLower.position.set(0, -0.27, -0.01);
    const fShin = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -0.21, 0.005),
        new THREE.Vector3(0, -0.24, 0.03),
      ],
      0.034,
      0.025,
      legMat,
      8,
      8
    );
    const fPaw = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), noseMat);
    fPaw.scale.set(1.02, 0.48, 1.35);
    fPaw.position.set(0, -0.242, 0.042);
    fLower.add(fShin, fPaw);
    front.add(fUpper, fLower);
    front.userData.lowerPivot = fLower;
    g.add(front);

    const hind = new THREE.Group();
    hind.position.set(sx * 0.138, 0.53, -0.29);
    const hUpper = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, 0.05, 0.02),
        new THREE.Vector3(0, -0.14, 0.048),
        new THREE.Vector3(0, -0.29, -0.075),
      ],
      0.088,
      0.036,
      wolfMat,
      10,
      8
    );
    const hLower = new THREE.Group();
    hLower.position.set(0, -0.29, -0.075);
    const hShin = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -0.22, 0.04),
        new THREE.Vector3(0, -0.25, 0.072),
      ],
      0.034,
      0.025,
      legMat,
      8,
      8
    );
    const hPaw = fPaw.clone();
    hPaw.position.set(0, -0.252, 0.082);
    hLower.add(hShin, hPaw);
    hind.add(hUpper, hLower);
    hind.userData.lowerPivot = hLower;
    g.add(hind);

    wolfLegs.push(hind, front);
  });

  const box = new THREE.Box3().setFromObject(g);
  g.children.forEach((ch) => {
    ch.position.y -= box.min.y;
  });

  g.scale.setScalar(isRidgeWolf ? 1.0 : 1.08);
  g.userData.legs = wolfLegs;
  g.userData.head = headGroup;
  g.userData.ears = ears;
  g.userData.tail = tailGroup;
  g.userData.torso = torso;
  return g;
}

function buildBearModel(): THREE.Group {
  const g = new THREE.Group();
  const bearPair = createFurTexturePair('#4D2610', '#241006', '#8B4B20', {
    dorsalDarkHex: '#1A0A03',
    grizzleAmount: 0.28, // Classic silver-tipped grizzly coat
  });
  const bearMat = makeFurMaterial(bearPair, '#C8A582', {
    roughness: 0.93,
    bumpScale: 0.032,
    sheen: 0.78,
  });
  const darkFurMat = makeFurMaterial(bearPair, '#6B4226', {
    roughness: 0.96,
    bumpScale: 0.034,
    sheen: 0.65,
  });
  const muzzleMat = makeVelvetSolid('#A67148', '#E9C8A6', 0.86);
  const noseMat = makeWetKeratin('#0B0D10', 0.12, 0.98);
  const padMat = makeWetKeratin('#1F1B18', 0.68, 0.25);
  const mouthMat = new THREE.MeshStandardMaterial({ color: '#3A1216', roughness: 0.55 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: '#9E3A42', roughness: 0.42 });
  const fangMat = makeWetKeratin('#F8F4EC', 0.18, 0.88);
  const clawMat = makeWetKeratin('#DDE4EC', 0.24, 0.72);

  // Towering grizzly silhouette lofted seamlessly (heavy rump -> broad ribcage -> iconic muscular hump)
  const torso = new THREE.Group();
  const bodyGeo = createLoftedBodyGeometry(
    [
      { z: -0.86, y: 0.78, rx: 0.1, ry: 0.11 },
      { z: -0.68, y: 0.84, rx: 0.45, ry: 0.42, ridge: 0.045, bellyFlat: 0.16 },
      { z: -0.35, y: 0.86, rx: 0.5, ry: 0.48, ridge: 0.055, bellyFlat: 0.24 },
      { z: 0.05, y: 0.9, rx: 0.54, ry: 0.52, ridge: 0.075, bellyFlat: 0.22 },
      { z: 0.37, y: 0.99, rx: 0.48, ry: 0.56, ridge: 0.18, bellyFlat: 0.16 }, // Grizzly shoulder hump
      { z: 0.64, y: 1.0, rx: 0.34, ry: 0.36, ridge: 0.07 },
      { z: 0.74, y: 1.0, rx: 0.15, ry: 0.16 },
    ],
    28,
    24
  );
  const body = new THREE.Mesh(bodyGeo, bearMat);
  body.castShadow = true;
  torso.add(body);

  // Muscular shoulder deltoid bolsters & heavy thigh haunches
  [-1, 1].forEach((sx) => {
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), bearMat);
    deltoid.scale.set(0.76, 1.15, 1.05);
    deltoid.position.set(sx * 0.35, 0.95, 0.36);
    deltoid.castShadow = true;
    torso.add(deltoid);

    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), bearMat);
    haunch.scale.set(0.78, 1.12, 1.14);
    haunch.position.set(sx * 0.33, 0.88, -0.46);
    haunch.castShadow = true;
    torso.add(haunch);
  });

  // Broad chest ruff / bib fur collar
  for (let i = -3; i <= 3; i++) {
    const ruff = createTaperedTubeMesh(
      [
        new THREE.Vector3(i * 0.09, 0.86 - Math.abs(i) * 0.03, 0.66),
        new THREE.Vector3(i * 0.11, 0.66 - Math.abs(i) * 0.025, 0.62 - Math.abs(i) * 0.04),
      ],
      0.095,
      0.026,
      darkFurMat,
      7,
      6
    );
    torso.add(ruff);
  }

  // Shaggy layered shoulder/hump & spine fur plumes for rugged organic silhouette
  for (let i = -3; i <= 3; i++) {
    const humpPlume = createTaperedTubeMesh(
      [
        new THREE.Vector3(i * 0.1, 1.4 - Math.abs(i) * 0.048, 0.48),
        new THREE.Vector3(i * 0.12, 1.5 - Math.abs(i) * 0.055, 0.18),
      ],
      0.115,
      0.028,
      i % 2 === 0 ? bearMat : darkFurMat,
      7,
      6
    );
    torso.add(humpPlume);

    if (Math.abs(i) <= 2) {
      const flankPlume = createTaperedTubeMesh(
        [
          new THREE.Vector3(i * 0.12, 1.24 - Math.abs(i) * 0.04, 0.06),
          new THREE.Vector3(i * 0.14, 1.2 - Math.abs(i) * 0.04, -0.34),
        ],
        0.09,
        0.024,
        bearMat,
        6,
        5
      );
      torso.add(flankPlume);
    }
  }
  g.add(torso);

  // Massive broad flat-skulled head + heavy brows + cheek ruffs + parted jaws & fangs
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.05, 0.76);
  const headGeo = createLoftedBodyGeometry(
    [
      { z: -0.24, y: 0.0, rx: 0.24, ry: 0.23 },
      { z: -0.02, y: 0.035, rx: 0.33, ry: 0.285, ridge: 0.028 },
      { z: 0.18, y: 0.005, rx: 0.255, ry: 0.215, bellyFlat: 0.26 },
      { z: 0.29, y: -0.048, rx: 0.14, ry: 0.13 },
    ],
    22,
    14
  );
  const headMesh = new THREE.Mesh(headGeo, bearMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Heavy grizzled cheekbone ruffs & brow ridges
  [-1, 1].forEach((sx) => {
    const brow = createTaperedTubeMesh(
      [
        new THREE.Vector3(sx * 0.045, 0.125, 0.22),
        new THREE.Vector3(sx * 0.16, 0.11, 0.19),
      ],
      0.042,
      0.026,
      darkFurMat,
      6,
      6
    );
    headGroup.add(brow);

    for (let r = 0; r < 3; r++) {
      const cheekTuft = createTaperedTubeMesh(
        [
          new THREE.Vector3(sx * (0.24 + r * 0.02), -0.02 + r * 0.04, 0.06 - r * 0.04),
          new THREE.Vector3(sx * (0.36 + r * 0.02), -0.08 + r * 0.02, -0.06 - r * 0.03),
        ],
        0.072,
        0.018,
        darkFurMat,
        6,
        5
      );
      headGroup.add(cheekTuft);
    }
  });

  // Sculpted nasal bridge & upper muzzle
  const snout = createTaperedTubeMesh(
    [
      new THREE.Vector3(0, -0.028, 0.14),
      new THREE.Vector3(0, -0.052, 0.39),
    ],
    0.14,
    0.095,
    muzzleMat,
    12,
    12
  );
  headGroup.add(snout);

  // Parted lower jaw, dark mouth cavity, tongue & 4 gleaming canine fangs
  const lowerJaw = createTaperedTubeMesh(
    [
      new THREE.Vector3(0, -0.115, 0.14),
      new THREE.Vector3(0, -0.148, 0.345),
    ],
    0.098,
    0.068,
    muzzleMat,
    10,
    10
  );
  headGroup.add(lowerJaw);

  const mouthCavity = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.038, 0.16), mouthMat);
  mouthCavity.position.set(0, -0.102, 0.27);
  headGroup.add(mouthCavity);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), tongueMat);
  tongue.scale.set(1.05, 0.35, 1.55);
  tongue.position.set(0, -0.114, 0.285);
  headGroup.add(tongue);

  [-1, 1].forEach((sx) => {
    const upperFang = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.038, 8), fangMat);
    upperFang.rotation.x = Math.PI;
    upperFang.position.set(sx * 0.044, -0.098, 0.352);
    headGroup.add(upperFang);

    const lowerFang = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.028, 8), fangMat);
    lowerFang.position.set(sx * 0.036, -0.118, 0.338);
    headGroup.add(lowerFang);
  });

  // Wet sculpted nose pad with nostrils
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 12), noseMat);
  nose.scale.set(1.28, 0.88, 0.92);
  nose.position.set(0, -0.03, 0.44);
  headGroup.add(nose);
  [-1, 1].forEach((sx) => {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), padMat);
    nostril.scale.set(1.1, 0.72, 0.6);
    nostril.position.set(sx * 0.028, -0.032, 0.49);
    headGroup.add(nostril);
  });

  // Deep-set amber eyes + cupped rounded grizzly ears with rim fur tufts
  const ears: THREE.Object3D[] = [];
  [-1, 1].forEach((sx) => {
    addLifelikeEye(headGroup, sx * 0.132, 0.072, 0.222, 0.026, '#4A2511', bearMat, sx as -1 | 1);
    const ear = new THREE.Group();
    ear.position.set(sx * 0.215, 0.25, -0.038);
    const outer = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), bearMat);
    outer.scale.set(0.95, 0.95, 0.5);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.02, 8, 16), darkFurMat);
    rim.position.z = 0.022;
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), muzzleMat);
    inner.scale.set(0.86, 0.86, 0.24);
    inner.position.z = 0.03;
    ear.add(outer, rim, inner);
    headGroup.add(ear);
    ears.push(ear);
  });
  g.add(headGroup);

  const shortTail = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), bearMat);
  shortTail.scale.set(0.95, 0.95, 1.18);
  shortTail.position.set(0, 0.82, -0.86);
  g.add(shortTail);

  // Helper to sculpt heavy paw with 5 individual toe knuckles, leathery pads & 5 sickle claws
  const buildBearPaw = (zOffset: number, parent: THREE.Group) => {
    const pawCore = new THREE.Mesh(new THREE.SphereGeometry(0.128, 14, 12), bearMat);
    pawCore.scale.set(1.08, 0.46, 1.32);
    pawCore.position.set(0, -0.255, zOffset);
    parent.add(pawCore);

    const mainPad = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 8), padMat);
    mainPad.scale.set(1.12, 0.24, 0.95);
    mainPad.position.set(0, -0.296, zOffset - 0.01);
    parent.add(mainPad);

    for (let c = -2; c <= 2; c++) {
      const spreadX = c * 0.039;
      const archZ = (2 - Math.abs(c)) * 0.016;
      const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), bearMat);
      knuckle.scale.set(0.92, 0.82, 1.25);
      knuckle.position.set(spreadX, -0.258, zOffset + 0.115 + archZ);
      parent.add(knuckle);

      const toePad = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), padMat);
      toePad.scale.set(0.95, 0.45, 1.15);
      toePad.position.set(spreadX, -0.292, zOffset + 0.115 + archZ);
      parent.add(toePad);

      const claw = createTaperedTubeMesh(
        [
          new THREE.Vector3(spreadX, -0.248, zOffset + 0.125 + archZ),
          new THREE.Vector3(spreadX * 1.04, -0.252, zOffset + 0.188 + archZ),
          new THREE.Vector3(spreadX * 1.04, -0.298, zOffset + 0.218 + archZ),
        ],
        0.016,
        0.0025,
        clawMat,
        8,
        6
      );
      parent.add(claw);
    }
  };

  // Massive pillar legs with articulated elbows/knees, shaggy feathering tufts & detailed paws
  const bearLegs: THREE.Object3D[] = [];
  [-1, 1].forEach((sx) => {
    const front = new THREE.Group();
    front.position.set(sx * 0.33, 0.62, 0.41);
    const fUpper = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, 0.1, 0.0),
        new THREE.Vector3(0, -0.24, -0.048),
        new THREE.Vector3(0, -0.34, 0.0),
      ],
      0.175,
      0.12,
      bearMat,
      12,
      12
    );
    const fTuft = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, -0.14, -0.1),
        new THREE.Vector3(0, -0.3, -0.17),
      ],
      0.068,
      0.018,
      darkFurMat,
      6,
      5
    );
    const fLower = new THREE.Group();
    fLower.position.set(0, -0.34, 0.0);
    const fFore = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -0.24, 0.025),
      ],
      0.118,
      0.102,
      bearMat,
      10,
      12
    );
    fLower.add(fFore);
    buildBearPaw(0.075, fLower);
    front.add(fUpper, fTuft, fLower);
    front.userData.lowerPivot = fLower;
    g.add(front);

    const hind = new THREE.Group();
    hind.position.set(sx * 0.32, 0.62, -0.45);
    const hUpper = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, 0.1, 0.03),
        new THREE.Vector3(0, -0.22, 0.04),
        new THREE.Vector3(0, -0.35, -0.055),
      ],
      0.195,
      0.12,
      bearMat,
      12,
      12
    );
    const hTuft = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, -0.15, -0.11),
        new THREE.Vector3(0, -0.31, -0.18),
      ],
      0.072,
      0.018,
      darkFurMat,
      6,
      5
    );
    const hLower = new THREE.Group();
    hLower.position.set(0, -0.35, -0.055);
    const hShin = createTaperedTubeMesh(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -0.24, 0.05),
      ],
      0.118,
      0.102,
      bearMat,
      10,
      12
    );
    hLower.add(hShin);
    buildBearPaw(0.115, hLower);
    hind.add(hUpper, hTuft, hLower);
    hind.userData.lowerPivot = hLower;
    g.add(hind);

    bearLegs.push(hind, front);
  });

  const box = new THREE.Box3().setFromObject(g);
  g.children.forEach((ch) => {
    ch.position.y -= box.min.y;
  });

  g.userData.legs = bearLegs;
  g.userData.head = headGroup;
  g.userData.ears = ears;
  g.userData.tail = shortTail;
  g.userData.torso = torso;
  return g;
}

export function buildWildlifeModel(
  a: Pick<ShivaAnimalState, 'id' | 'species' | 'name'>,
  shared: SharedWildlifeGeometries
): THREE.Group {
  if (a.species === 'deer') return buildDeerModel(a);
  if (a.species === 'hare') return buildHareModel(a);
  if (a.species === 'bird') return buildBirdModel(a, shared);
  if (a.species === 'wolf') return buildWolfModel(a);
  return buildBearModel();
}

/* -------------------------------------------------------------------------- */
/*       NEW HERO SHOWCASE ANIMALS: SNOW LEOPARD, RED FOX & GOLDEN EAGLE      */
/* -------------------------------------------------------------------------- */

function buildSnowLeopardModel(): THREE.Group {
  const g = new THREE.Group();
  const coatPair = createFurTexturePair('#D8DCE2', '#94A3B8', '#F8FAFC', {
    dorsalDarkHex: '#64748B',
    spots: { color: '#1F2937', count: 54, soft: true },
    grizzleAmount: 0.25,
  });
  const furMat = makeFurMaterial(coatPair, '#E2E8F0', { roughness: 0.84, bumpScale: 0.02, sheen: 0.8 });
  const ruffMat = makeVelvetSolid('#F1F5F9', '#FFFFFF', 0.9);
  const padMat = makeWetKeratin('#1E293B', 0.35, 0.5);
  const whiskerMat = new THREE.MeshBasicMaterial({ color: '#F8FAFC', transparent: true, opacity: 0.65 });

  const torsoGroup = new THREE.Group();
  const bodyGeo = createLoftedBodyGeometry(
    [
      { z: -0.66, y: 0.58, rx: 0.14, ry: 0.16 },
      { z: -0.44, y: 0.6, rx: 0.22, ry: 0.22, bellyFlat: 0.12 },
      { z: -0.1, y: 0.57, rx: 0.21, ry: 0.21, bellyFlat: 0.24 },
      { z: 0.28, y: 0.59, rx: 0.23, ry: 0.24, ridge: 0.03 },
      { z: 0.54, y: 0.63, rx: 0.2, ry: 0.21 },
      { z: 0.68, y: 0.68, rx: 0.13, ry: 0.13 },
    ],
    24,
    22
  );
  const body = new THREE.Mesh(bodyGeo, furMat);
  body.castShadow = true;
  body.receiveShadow = true;
  torsoGroup.add(body);

  // Thick snowy chest ruff
  const chestRuff = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), ruffMat);
  chestRuff.scale.set(0.95, 1.12, 0.82);
  chestRuff.position.set(0, 0.56, 0.5);
  torsoGroup.add(chestRuff);

  // Sculpted feline head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0.74);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.148, 20, 18), furMat);
  skull.scale.set(1.04, 0.9, 1.12);
  skull.castShadow = true;
  headGroup.add(skull);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 14), ruffMat);
  muzzle.scale.set(1.05, 0.74, 1.16);
  muzzle.position.set(0, -0.04, 0.125);
  headGroup.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), makeWetKeratin('#334155', 0.22, 0.85));
  nose.scale.set(1.2, 0.82, 0.85);
  nose.position.set(0, -0.02, 0.212);
  headGroup.add(nose);

  addLifelikeEye(headGroup, 0.068, 0.032, 0.118, 0.025, '#10B981', padMat, 1);
  addLifelikeEye(headGroup, -0.068, 0.032, 0.118, 0.025, '#10B981', padMat, -1);

  const ears: THREE.Object3D[] = [];
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), furMat);
    ear.scale.set(0.75, 1.12, 0.42);
    ear.position.set(side * 0.11, 0.125, -0.01);
    ear.rotation.z = side * -0.4;
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), ruffMat);
    inner.scale.set(0.65, 0.88, 0.35);
    inner.position.set(side * 0.004, -0.002, 0.016);
    ear.add(inner);
    headGroup.add(ear);
    ears.push(ear);

    // Translucent feline whiskers
    for (let w = 0; w < 3; w++) {
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0005, 0.14, 4), whiskerMat);
      whisker.rotation.z = Math.PI / 2 + side * (0.08 + w * 0.09);
      whisker.position.set(side * 0.115, -0.042 + w * 0.01, 0.155 - w * 0.008);
      headGroup.add(whisker);
    }
  });
  torsoGroup.add(headGroup);

  // Iconic thick plush curling snow leopard tail (almost body length!)
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.56, -0.62),
    new THREE.Vector3(0, 0.44, -0.92),
    new THREE.Vector3(0.08, 0.38, -1.24),
    new THREE.Vector3(0.18, 0.46, -1.48),
    new THREE.Vector3(0.12, 0.62, -1.56),
  ]);
  const tailGroup = new THREE.Group();
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 26, 0.068, 12, false), furMat);
  tailMesh.castShadow = true;
  tailGroup.add(tailMesh);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), padMat);
  tailTip.position.set(0.12, 0.62, -1.56);
  tailGroup.add(tailTip);
  torsoGroup.add(tailGroup);

  g.add(torsoGroup);

  // 4 powerful snowshoe-pawed legs
  const legs: THREE.Object3D[] = [];
  const legDefs = [
    { x: -0.155, z: 0.42, front: true },
    { x: 0.155, z: 0.42, front: true },
    { x: -0.155, z: -0.45, front: false },
    { x: 0.155, z: -0.45, front: false },
  ];
  legDefs.forEach((ld) => {
    const hip = new THREE.Group();
    hip.position.set(ld.x, 0.54, ld.z);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(ld.front ? 0.074 : 0.082, 0.24, 6, 12), furMat);
    upper.position.set(0, -0.15, ld.front ? 0.01 : -0.02);
    upper.rotation.x = ld.front ? -0.12 : 0.24;
    upper.castShadow = true;
    hip.add(upper);

    const lowerPivot = new THREE.Group();
    lowerPivot.position.set(0, -0.28, ld.front ? 0.02 : -0.06);
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.2, 6, 12), furMat);
    lower.position.set(0, -0.11, 0);
    lower.castShadow = true;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), ruffMat);
    paw.scale.set(1.1, 0.52, 1.38);
    paw.position.set(0, -0.22, 0.032);
    lowerPivot.add(lower, paw);
    hip.add(lowerPivot);
    hip.userData.lowerPivot = lowerPivot;
    g.add(hip);
    legs.push(hip);
  });

  g.userData.legs = legs;
  g.userData.head = headGroup;
  g.userData.ears = ears;
  g.userData.tail = tailGroup;
  g.userData.torso = torsoGroup;
  return g;
}

function buildRedFoxModel(): THREE.Group {
  const g = new THREE.Group();
  const coatPair = createFurTexturePair('#C2410C', '#7C2D12', '#FB923C', {
    dorsalDarkHex: '#9A3412',
    grizzleAmount: 0.16,
  });
  const furMat = makeFurMaterial(coatPair, '#FDBA74', { roughness: 0.85, bumpScale: 0.018, sheen: 0.72 });
  const creamMat = makeVelvetSolid('#FFF7ED', '#FFFFFF', 0.9);
  const darkMat = makeVelvetSolid('#1C1917', '#44403C', 0.78);

  const torsoGroup = new THREE.Group();
  const bodyGeo = createLoftedBodyGeometry(
    [
      { z: -0.44, y: 0.44, rx: 0.11, ry: 0.12 },
      { z: -0.26, y: 0.46, rx: 0.155, ry: 0.155 },
      { z: 0.04, y: 0.44, rx: 0.14, ry: 0.145, bellyFlat: 0.18 },
      { z: 0.28, y: 0.47, rx: 0.155, ry: 0.17 },
      { z: 0.42, y: 0.56, rx: 0.105, ry: 0.115 },
    ],
    22,
    20
  );
  const body = new THREE.Mesh(bodyGeo, furMat);
  body.castShadow = true;
  torsoGroup.add(body);

  // Snowy white chest bib
  const bib = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), creamMat);
  bib.scale.set(0.92, 1.25, 0.78);
  bib.position.set(0, 0.44, 0.34);
  torsoGroup.add(bib);

  // Head & pointed slender fox muzzle
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.62, 0.46);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.112, 18, 16), furMat);
  skull.scale.set(1.06, 0.88, 1.08);
  skull.castShadow = true;
  headGroup.add(skull);

  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), creamMat);
  cheekL.position.set(-0.072, -0.028, 0.032);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.072;
  headGroup.add(cheekL, cheekR);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.21, 14), furMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.026, 0.145);
  headGroup.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), makeWetKeratin('#0F172A', 0.18, 0.9));
  nose.position.set(0, -0.022, 0.252);
  headGroup.add(nose);

  addLifelikeEye(headGroup, 0.052, 0.026, 0.088, 0.02, '#F59E0B', darkMat, 1);
  addLifelikeEye(headGroup, -0.052, 0.026, 0.088, 0.02, '#F59E0B', darkMat, -1);

  const ears: THREE.Object3D[] = [];
  [-1, 1].forEach((side) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.074, 0.095, -0.01);
    ear.rotation.z = side * -0.26;
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.155, 10), furMat);
    outer.position.y = 0.068;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.068, 8), darkMat);
    tip.position.y = 0.118;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.105, 8), creamMat);
    inner.position.set(0, 0.055, 0.018);
    ear.add(outer, tip, inner);
    headGroup.add(ear);
    ears.push(ear);
  });
  torsoGroup.add(headGroup);

  // Iconic bushy white-tipped fox brush tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.43, -0.4);
  const tCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.04, -0.28),
    new THREE.Vector3(0, -0.08, -0.56),
  ]);
  const brush = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 18, 0.082, 12, false), furMat);
  brush.castShadow = true;
  const whiteTip = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), creamMat);
  whiteTip.scale.set(0.9, 0.9, 1.55);
  whiteTip.position.set(0, -0.08, -0.62);
  tailGroup.add(brush, whiteTip);
  torsoGroup.add(tailGroup);

  g.add(torsoGroup);

  // 4 slender legs with charcoal stockings
  const legs: THREE.Object3D[] = [];
  [
    { x: -0.105, z: 0.25, front: true },
    { x: 0.105, z: 0.25, front: true },
    { x: -0.105, z: -0.28, front: false },
    { x: 0.105, z: -0.28, front: false },
  ].forEach((ld) => {
    const hip = new THREE.Group();
    hip.position.set(ld.x, 0.42, ld.z);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.18, 5, 10), furMat);
    upper.position.y = -0.11;
    upper.castShadow = true;
    hip.add(upper);

    const lowerPivot = new THREE.Group();
    lowerPivot.position.set(0, -0.22, 0);
    const stocking = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.18, 5, 10), darkMat);
    stocking.position.y = -0.095;
    stocking.castShadow = true;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), darkMat);
    paw.scale.set(0.95, 0.56, 1.32);
    paw.position.set(0, -0.19, 0.02);
    lowerPivot.add(stocking, paw);
    hip.add(lowerPivot);
    hip.userData.lowerPivot = lowerPivot;
    g.add(hip);
    legs.push(hip);
  });

  g.userData.legs = legs;
  g.userData.head = headGroup;
  g.userData.ears = ears;
  g.userData.tail = tailGroup;
  g.userData.torso = torsoGroup;
  return g;
}

function buildGoldenEagleModel(shared: SharedWildlifeGeometries): THREE.Group {
  const g = new THREE.Group();
  const bodyPair = createFeatherPlumagePair('#3F2718', '#26170F', '#78350F');
  const bodyMat = makeFurMaterial(bodyPair, '#B45309', { roughness: 0.72, bumpScale: 0.014, sheen: 0.45 });
  const goldMantleMat = makeVelvetSolid('#D97706', '#FCD34D', 0.62);
  const flightMat = makeVelvetSolid('#1F1612', '#57534E', 0.76);
  const beakMat = makeWetKeratin('#1E293B', 0.24, 0.85);
  const cereMat = makeWetKeratin('#EAB308', 0.3, 0.65);

  const torso = new THREE.Group();
  const bodyMesh = new THREE.Mesh(
    createLoftedBodyGeometry(
      [
        { z: -0.34, y: 0.02, rx: 0.058, ry: 0.052 },
        { z: -0.14, y: 0.04, rx: 0.145, ry: 0.132 },
        { z: 0.12, y: 0.08, rx: 0.165, ry: 0.148 },
        { z: 0.32, y: 0.14, rx: 0.11, ry: 0.105 },
      ],
      20,
      16
    ),
    bodyMat
  );
  bodyMesh.castShadow = true;
  torso.add(bodyMesh);

  // Golden nape mantle feathers (signature of Aquila chrysaetos!)
  const mantle = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), goldMantleMat);
  mantle.scale.set(0.95, 0.78, 1.35);
  mantle.position.set(0, 0.175, 0.27);
  torso.add(mantle);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.21, 0.38);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 14), goldMantleMat);
  cranium.scale.set(0.96, 0.86, 1.18);
  headGroup.add(cranium);

  const cere = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), cereMat);
  cere.position.set(0, 0.008, 0.095);
  headGroup.add(cere);

  const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.105, 10), beakMat);
  upperBeak.rotation.x = Math.PI / 2 + 0.32;
  upperBeak.position.set(0, -0.01, 0.14);
  headGroup.add(upperBeak);

  addLifelikeEye(headGroup, 0.056, 0.022, 0.052, 0.018, '#F59E0B', bodyMat, 1);
  addLifelikeEye(headGroup, -0.056, 0.022, 0.052, 0.018, '#F59E0B', bodyMat, -1);
  torso.add(headGroup);

  // Broad majestic multi-feather swept wings
  const wingL = buildMultiFeatherWing(-1, true, false, false, bodyMat, flightMat, goldMantleMat, shared);
  const wingR = buildMultiFeatherWing(1, true, false, false, bodyMat, flightMat, goldMantleMat, shared);
  wingL.position.set(-0.14, 0.1, 0.12);
  wingR.position.set(0.14, 0.1, 0.12);
  wingL.scale.setScalar(1.38);
  wingR.scale.setScalar(1.38);
  torso.add(wingL, wingR);

  // Broad fanned tail feathers
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.02, -0.34);
  for (let i = -3; i <= 3; i++) {
    const tf = new THREE.Mesh(shared.tailFeatherGeo, i === 0 ? bodyMat : flightMat);
    tf.scale.set(1.32, 1.0, 1.55);
    tf.rotation.y = Math.PI + i * 0.14;
    tf.rotation.x = 0.06;
    tailGroup.add(tf);
  }
  torso.add(tailGroup);

  // Yellow talons tucked in soaring posture
  [-0.07, 0.07].forEach((tx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.011, 0.12, 8), cereMat);
    leg.position.set(tx, -0.095, -0.14);
    leg.rotation.x = 0.85;
    torso.add(leg);
  });

  g.add(torso);
  g.userData.wings = [wingL, wingR];
  g.userData.head = headGroup;
  g.userData.tail = tailGroup;
  g.userData.torso = torso;
  return g;
}

export function buildShowcaseAnimalModel(
  id: string,
  shared: SharedWildlifeGeometries
): THREE.Group | null {
  if (id === 'showcase-irbis') return buildSnowLeopardModel();
  if (id === 'showcase-fox') return buildRedFoxModel();
  if (id === 'showcase-eagle') return buildGoldenEagleModel(shared);
  return null;
}

export function animateWildlifeModel(
  g: THREE.Group,
  animal: Pick<ShivaAnimalState, 'species' | 'behavior' | 'x' | 'z'> & { id?: string },
  elapsed: number,
  overrideMoving?: boolean,
  actionBurst: boolean = false
): void {
  const roaming =
    overrideMoving !== undefined
      ? overrideMoving
      : animal.behavior === 'roaming' || animal.behavior === 'hunting' || animal.behavior === 'fleeing';

  const isEagle = animal.id === 'showcase-eagle';
  const isFox = animal.id === 'showcase-fox';
  const isIrbis = animal.id === 'showcase-irbis';

  // Periodic natural eye blinking on every animal
  let eyeNodes = g.userData.__eyeNodes as THREE.Object3D[] | undefined;
  if (!eyeNodes) {
    eyeNodes = [];
    g.traverse((obj) => {
      if (obj.userData?.isWildlifeEye) eyeNodes!.push(obj);
    });
    g.userData.__eyeNodes = eyeNodes;
  }
  const blinkPhase = (elapsed * 0.52 + (animal.x || 0) * 0.37) % 1;
  const blinkScaleY = blinkPhase > 0.94 ? 0.14 + Math.abs(blinkPhase - 0.97) * 28 : 1;
  for (let i = 0; i < eyeNodes.length; i++) {
    eyeNodes[i].scale.y = Math.min(1, blinkScaleY);
  }

  if ((animal.species === 'bird' || isEagle) && Array.isArray(g.userData.wings)) {
    const isLargeRaptor = animal.id === 'bird-1' || isEagle;
    const flapSpeed = (isLargeRaptor ? 5.2 : 11.4) * (actionBurst ? 1.55 : 1);
    const flapAmp = (isLargeRaptor ? 0.42 : 0.56) * (actionBurst ? 1.32 : 1);
    const flapWave = Math.sin(elapsed * flapSpeed + animal.x);
    const flap = flapWave * flapAmp;
    g.userData.wings[0].rotation.z = flap;
    g.userData.wings[1].rotation.z = -flap;
    g.userData.wings[0].rotation.y = flapWave * -0.16;
    g.userData.wings[1].rotation.y = flapWave * 0.16;
    if (overrideMoving === undefined) {
      g.rotation.z = Math.sin(elapsed * 1.2 + animal.x) * 0.22;
    }
    if (g.userData.tail) {
      g.userData.tail.rotation.x = Math.sin(elapsed * 2.8 + animal.x) * (actionBurst ? 0.22 : 0.1);
    }
    if (g.userData.head) {
      g.userData.head.rotation.y = Math.sin(elapsed * 1.8 + animal.z) * 0.2;
      g.userData.head.rotation.x = actionBurst ? -0.18 + Math.sin(elapsed * 6) * 0.08 : Math.sin(elapsed * 1.3) * 0.08;
    }
    return;
  }

  if (Array.isArray(g.userData.legs)) {
    const legs = g.userData.legs as THREE.Object3D[];
    const freq =
      animal.species === 'bear'
        ? 4.2
        : animal.species === 'hare'
        ? 8.8
        : isFox
        ? 7.2
        : isIrbis
        ? 5.0
        : animal.behavior === 'hunting' || animal.behavior === 'fleeing'
        ? 10.6
        : 5.8;
    const amp = roaming || actionBurst ? (animal.species === 'bear' ? 0.3 : animal.species === 'hare' ? 0.52 : 0.44) : 0.0;
    const phase = elapsed * freq * (actionBurst ? 1.25 : 1) + animal.x;
    const s = Math.sin(phase);
    const c = Math.cos(phase);

    if (legs.length === 4) {
      if (animal.species === 'hare') {
        legs[0].rotation.x = s * amp * 0.85;
        legs[2].rotation.x = s * amp * 0.85;
        legs[1].rotation.x = -s * amp * 0.72;
        legs[3].rotation.x = -s * amp * 0.72;
      } else {
        const signs = [1, -1, -1, 1];
        for (let i = 0; i < 4; i++) {
          const swing = Math.sin(phase + (signs[i] < 0 ? Math.PI : 0));
          const lift = Math.max(0, Math.cos(phase + (signs[i] < 0 ? Math.PI : 0)));
          legs[i].rotation.x = swing * amp;
          const lower = legs[i].userData.lowerPivot as THREE.Object3D | undefined;
          if (lower) {
            lower.rotation.x = roaming || actionBurst ? lift * 0.36 : 0.0;
          }
        }
        if (g.userData.torso && (roaming || actionBurst)) {
          g.userData.torso.position.y = Math.abs(c) * (animal.species === 'bear' ? 0.02 : 0.015);
        }
      }
    }
  }

  if (g.userData.tail) {
    const tail = g.userData.tail as THREE.Object3D;
    tail.rotation.y = Math.sin(elapsed * (roaming || actionBurst ? 4.8 : 2.1) + animal.z) * (isIrbis ? 0.32 : 0.24);
    if (animal.species === 'wolf' || isFox || isIrbis) {
      tail.rotation.x = (actionBurst ? 0.22 : 0) + Math.sin(elapsed * 2.5) * 0.07;
    }
  }

  if (Array.isArray(g.userData.ears)) {
    const ears = g.userData.ears as THREE.Object3D[];
    const twitch = Math.pow(Math.max(0, Math.sin(elapsed * 1.9 + animal.x * 0.7)), 14) * 0.24;
    if (ears[0]) ears[0].rotation.x = (actionBurst ? 0.12 : -0.18) - twitch;
    if (ears[1]) ears[1].rotation.x = (actionBurst ? 0.12 : -0.18) + twitch * 0.45;
  }

  if (g.userData.neckPivot && animal.species === 'deer') {
    const neck = g.userData.neckPivot as THREE.Object3D;
    neck.rotation.x = actionBurst
      ? -0.22 + Math.sin(elapsed * 5.2) * 0.08
      : roaming
      ? Math.sin(elapsed * 3.0) * 0.055
      : 0.14 + Math.sin(elapsed * 1.4 + animal.x) * 0.12;
  }

  if (g.userData.head) {
    const head = g.userData.head as THREE.Object3D;
    if (actionBurst) {
      head.rotation.x = -0.26 + Math.sin(elapsed * 6.5) * 0.08;
      head.rotation.y = Math.sin(elapsed * 3.2) * 0.18;
    } else if (animal.species === 'bear') {
      head.rotation.y = Math.sin(elapsed * 1.05 + animal.x) * 0.16;
      head.rotation.x = Math.sin(elapsed * 0.9) * 0.06;
    } else if (animal.species === 'wolf' || isFox || isIrbis) {
      head.rotation.y = Math.sin(elapsed * 1.3 + animal.z) * 0.16;
      head.rotation.z = Math.sin(elapsed * 0.8 + animal.x) * 0.05;
      head.rotation.x = isIrbis ? Math.sin(elapsed * 1.1) * 0.06 : 0;
    } else if (animal.species === 'hare') {
      head.rotation.y = Math.sin(elapsed * 2.2 + animal.x) * 0.14;
      head.rotation.x = Math.sin(elapsed * 5.2) * 0.028;
    } else if (animal.species === 'deer') {
      head.rotation.y = Math.sin(elapsed * 1.15 + animal.x) * 0.18;
    }
  }

  if (g.userData.torso) {
    const torso = g.userData.torso as THREE.Object3D;
    const breathAmp = actionBurst ? 0.032 : roaming ? 0.022 : 0.015;
    const breathRate = actionBurst ? 5.2 : roaming ? 3.4 : 2.2;
    const breath = 1 + Math.sin(elapsed * breathRate + animal.x) * breathAmp;
    torso.scale.set(1 + (breath - 1) * 0.45, breath, 1);
  }
}
