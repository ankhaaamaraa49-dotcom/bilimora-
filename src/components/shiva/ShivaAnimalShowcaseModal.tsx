import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Play,
  Pause,
  ShieldAlert,
  RotateCw,
  Sparkles,
  Focus,
} from 'lucide-react';
import type { ShivaAnimalState } from '../../types/shiva.ts';
import {
  addStudioSoftboxes,
  createLabDeckTexture,
  createRadialShadowTexture,
  detectSoftwareWebGL,
  disposeObjectTree,
  scheduleNextLoopFrame,
} from './three/shiva3dShared.ts';
import {
  animateWildlifeModel,
  buildShowcaseAnimalModel,
  buildWildlifeModel,
  createSharedWildlifeGeometries,
  disposeSharedWildlifeGeometries,
  getWildlifeSpec,
} from './three/shivaWildlifeModels.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import {
  getLocalizedWildlifeText,
  SHIVA_BEHAVIOR_LABELS,
  SHIVA_SPECIES_LABELS,
} from '../../i18n/shivaTranslations.ts';

interface ShivaAnimalShowcaseModalProps {
  animals: ShivaAnimalState[];
  selectedAnimalId: string | null;
  onSelectAnimal: (id: string) => void;
  onClose: () => void;
}

type CameraAnglePreset = 'hero' | 'side' | 'front' | 'portrait';
type StudioMood = 'dark' | 'sunset' | 'light';

const BONUS_SHOWCASE_ANIMALS: ShivaAnimalState[] = [
  {
    id: 'showcase-irbis',
    name: 'Снежный барс (Ирбис)',
    species: 'wolf',
    temperament: 'potentially_dangerous',
    x: 0,
    z: 0,
    headingRad: 0,
    speed: 0,
    behavior: 'roaming',
    hp: 100,
    maxHp: 100,
    alive: true,
  },
  {
    id: 'showcase-fox',
    name: 'Рыжая лиса',
    species: 'wolf',
    temperament: 'friendly',
    x: 0,
    z: 0,
    headingRad: 0,
    speed: 0,
    behavior: 'roaming',
    hp: 100,
    maxHp: 100,
    alive: true,
  },
  {
    id: 'showcase-eagle',
    name: 'Беркут',
    species: 'bird',
    temperament: 'potentially_dangerous',
    x: 0,
    z: 0,
    headingRad: 0,
    speed: 0,
    behavior: 'roaming',
    hp: 100,
    maxHp: 100,
    alive: true,
  },
];

const BONUS_TRANSLATIONS: Record<string, { title: Record<'ru' | 'mn' | 'en', string>; sub: Record<'ru' | 'mn' | 'en', string>; traits: Record<'ru' | 'mn' | 'en', string[]> }> = {
  'showcase-irbis': {
    title: { ru: 'Снежный барс (Ирбис)', mn: 'Цоохор ирвэс', en: 'Snow Leopard (Irbis)' },
    sub: { ru: 'Редкий властелин Алтая и Гоби', mn: 'Алтай, Говийн ховор эзэн', en: 'Rare sentinel of Altai & Gobi' },
    traits: {
      ru: ['Розеточный пятнистый мех', 'Пышный хвост-балансир', 'Изумрудные глаза и усы'],
      mn: ['Толботой үслэг арьс', 'Урт тэнцвэрт сүүл', 'Ногоон нүд ба сахал'],
      en: ['Rosette-spotted fur coat', 'Plush balancing tail', 'Emerald eyes & whiskers'],
    },
  },
  'showcase-fox': {
    title: { ru: 'Рыжая лиса', mn: 'Шар үнэг', en: 'Red Fox' },
    sub: { ru: 'Стремительный степной охотник', mn: 'Тал хээрийн хурдан анчин', en: 'Swift steppe hunter' },
    traits: {
      ru: ['Огненный мех и белая манишка', 'Чёрные гольфы и чуткие уши', 'Хвост с белым кончиком'],
      mn: ['Улаан шар үс ба цагаан цээж', 'Хар шилбэ ба сортоотой чих', 'Цагаан үзүүртэй сүүл'],
      en: ['Russet coat & white bib', 'Charcoal stockings & ears', 'White-tipped brush tail'],
    },
  },
  'showcase-eagle': {
    title: { ru: 'Беркут', mn: 'Бүргэд', en: 'Golden Eagle' },
    sub: { ru: 'Король горного неба', mn: 'Уулын тэнгэрийн хаан', en: 'King of the mountain sky' },
    traits: {
      ru: ['Золотистый затылочный плащ', 'Многоперьевой размах крыльев', 'Крючковатый клюв и когти'],
      mn: ['Алтлаг шилний өд', 'Өргөн дэвэх далавч', 'Дэгээ хошуу ба сарвуу'],
      en: ['Golden nape mantle', 'Broad multi-feather wingspan', 'Hooked beak & talons'],
    },
  },
};

export const ShivaAnimalShowcaseModal: React.FC<ShivaAnimalShowcaseModalProps> = ({
  animals,
  selectedAnimalId,
  onSelectAnimal,
  onClose,
}) => {
  const { lang, tr } = useLanguage();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [studioMood, setStudioMood] = useState<StudioMood>('dark');
  const [animateGait, setAnimateGait] = useState<boolean>(true);
  const [actionBurst, setActionBurst] = useState<boolean>(false);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<CameraAnglePreset>('hero');
  const [presetNonce, setPresetNonce] = useState<number>(0);
  const [localBonusId, setLocalBonusId] = useState<string | null>(null);

  const allAnimals = React.useMemo(() => [...animals, ...BONUS_SHOWCASE_ANIMALS], [animals]);

  const themeRef = useRef<StudioMood>(studioMood);
  const gaitRef = useRef<boolean>(animateGait);
  const actionRef = useRef<boolean>(actionBurst);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const cameraPresetRef = useRef<{ preset: CameraAnglePreset; nonce: number }>({
    preset: 'hero',
    nonce: 0,
  });

  const effectiveId = localBonusId || selectedAnimalId;
  const selectedIndex = Math.max(
    0,
    allAnimals.findIndex((a) => a.id === effectiveId)
  );
  const activeAnimal = allAnimals[selectedIndex] || allAnimals[0] || null;
  const activeAnimalRef = useRef<ShivaAnimalState | null>(activeAnimal);

  const selectAnyAnimal = React.useCallback(
    (id: string) => {
      if (BONUS_SHOWCASE_ANIMALS.some((b) => b.id === id)) {
        setLocalBonusId(id);
      } else {
        setLocalBonusId(null);
        onSelectAnimal(id);
      }
    },
    [onSelectAnimal]
  );

  useEffect(() => {
    themeRef.current = studioMood;
  }, [studioMood]);

  useEffect(() => {
    gaitRef.current = animateGait;
  }, [animateGait]);

  useEffect(() => {
    actionRef.current = actionBurst;
  }, [actionBurst]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    activeAnimalRef.current = activeAnimal;
  }, [activeAnimal]);

  useEffect(() => {
    cameraPresetRef.current = { preset: cameraPreset, nonce: presetNonce };
  }, [cameraPreset, presetNonce]);

  const applyCameraPreset = (preset: CameraAnglePreset) => {
    setCameraPreset(preset);
    setPresetNonce((n) => n + 1);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.key) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') onClose();
      if (k === 'arrowright' && allAnimals.length > 0) {
        selectAnyAnimal(allAnimals[(selectedIndex + 1) % allAnimals.length].id);
      }
      if (k === 'arrowleft' && allAnimals.length > 0) {
        selectAnyAnimal(allAnimals[(selectedIndex - 1 + allAnimals.length) % allAnimals.length].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [allAnimals, onClose, selectAnyAnimal, selectedIndex]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(mount.clientWidth || 720, mount.clientHeight || 480);
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0A1018');
    scene.fog = new THREE.Fog('#0A1018', 7.5, 19);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      38,
      (mount.clientWidth || 720) / Math.max(1, mount.clientHeight || 480),
      0.08,
      45
    );
    camera.position.set(2.1, 1.2, 2.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.55;
    controls.maxDistance = 6.8;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 0.55, 0);

    // 3-Point Warm/Cool Studio Rig tuned for fur sheen & feather iridescence
    const hemi = new THREE.HemisphereLight('#E0F2FE', '#2E251D', 0.96);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF5E0', 2.6);
    keyLight.position.set(4.0, 5.8, 3.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    const d = 2.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    // Strong cool rim backlight catches grazing fur sheen & wing contours
    const rimLight = new THREE.DirectionalLight('#7DD3FC', 1.65);
    rimLight.position.set(-4.2, 3.6, -3.8);
    scene.add(rimLight);

    // Subtle warm bounce side fill to model musculature without crushing shadows
    const fillLight = new THREE.DirectionalLight('#FDE68A', 0.65);
    fillLight.position.set(-2.5, 1.2, 3.5);
    scene.add(fillLight);

    addStudioSoftboxes(scene, isSoftwareGl, 'dark');

    // Pedestal Turntable Deck + Subtle Natural Perimeter Moss & Stone Ring
    const deckDark = createLabDeckTexture(renderer, '#38BDF8', 'dark');
    const deckLight = createLabDeckTexture(renderer, '#1D4ED8', 'light');
    const deckMat = new THREE.MeshStandardMaterial({
      map: deckDark,
      roughness: 0.46,
      metalness: 0.28,
    });
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.92, 0.16, 64), deckMat);
    pedestal.position.y = -0.08;
    pedestal.receiveShadow = !isSoftwareGl;
    scene.add(pedestal);

    const ringMat = new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#0284C7',
      emissiveIntensity: 0.85,
      roughness: 0.22,
      metalness: 0.8,
    });
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.024, 12, 72), ringMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.y = 0.002;
    scene.add(bezel);

    // Subtle low-profile peripheral moss pebbles & grass blades (never obscuring paws/hooves)
    const dioramaGroup = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.88, metalness: 0.04 });
    const mossMat = new THREE.MeshStandardMaterial({ color: '#3F6212', roughness: 0.92 });
    const bladeGeo = new THREE.ConeGeometry(0.016, 0.12, 4);
    bladeGeo.translate(0, 0.06, 0);
    const bladeCount = 42;
    const grassMesh = new THREE.InstancedMesh(bladeGeo, mossMat, bladeCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < bladeCount; i++) {
      const ang = (i / bladeCount) * Math.PI * 2 + (i % 3) * 0.09;
      const rad = 1.38 + (i % 5) * 0.065;
      dummy.position.set(Math.cos(ang) * rad, 0.0, Math.sin(ang) * rad);
      dummy.rotation.set((i % 3 - 1) * 0.14, ang, (i % 2 === 0 ? 1 : -1) * 0.18);
      dummy.scale.setScalar(0.68 + (i % 4) * 0.18);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(i, dummy.matrix);
    }
    grassMesh.instanceMatrix.needsUpdate = true;
    grassMesh.computeBoundingSphere();
    dioramaGroup.add(grassMesh);

    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + 0.3;
      const rad = 1.48 + (i % 2) * 0.11;
      const pebble = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.055 + (i % 3) * 0.02, 0),
        stoneMat
      );
      pebble.position.set(Math.cos(ang) * rad, 0.018, Math.sin(ang) * rad);
      pebble.scale.set(1.2, 0.52, 0.95);
      pebble.rotation.y = ang;
      dioramaGroup.add(pebble);
    }
    scene.add(dioramaGroup);

    const shadowTex = createRadialShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.55, 2.55),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.5,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.004;
    scene.add(shadowPlane);

    // Floating atmospheric golden dust / snow motes around turntable (InstancedMesh, zero GC)
    const moteCount = 48;
    const moteGeo = new THREE.SphereGeometry(0.012, 6, 6);
    const moteMat = new THREE.MeshBasicMaterial({
      color: '#BAE6FD',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const moteMesh = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    const moteSeeds = Array.from({ length: moteCount }, (_, i) => ({
      ang: (i / moteCount) * Math.PI * 2 + (i % 5) * 0.21,
      rad: 0.72 + (i % 9) * 0.14,
      y: 0.15 + (i % 11) * 0.13,
      spd: 0.18 + (i % 4) * 0.08,
      sc: 0.55 + (i % 3) * 0.45,
    }));
    moteMesh.frustumCulled = false;
    scene.add(moteMesh);

    const sharedGeos = createSharedWildlifeGeometries();
    const sharedGeoSet = new Set<THREE.BufferGeometry>(Object.values(sharedGeos));

    let currentAnimalId = '';
    let lastPresetNonce = 0;
    let modelGroup: THREE.Group | null = null;
    let cameraGoal: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    let userDragging = false;
    controls.addEventListener('start', () => {
      userDragging = true;
      cameraGoal = null;
    });

    const computeCameraGoal = (animal: ShivaAnimalState, preset: CameraAnglePreset) => {
      const spec = getWildlifeSpec(animal);
      const yOff = spec.isBird ? 0.5 : 0;
      const target = new THREE.Vector3(0, spec.targetY + yOff, 0);
      if (preset === 'side') {
        return {
          pos: new THREE.Vector3(spec.cameraDist * 1.02, spec.cameraY * 0.88 + yOff, 0.12),
          target,
        };
      }
      if (preset === 'front') {
        return {
          pos: new THREE.Vector3(0.08, spec.cameraY * 0.94 + yOff, spec.cameraDist * 0.96),
          target,
        };
      }
      if (preset === 'portrait') {
        const faceZ = spec.isBird ? 0.52 : 0.78;
        return {
          pos: new THREE.Vector3(spec.cameraDist * 0.28, spec.targetY + yOff + 0.14, faceZ + spec.cameraDist * 0.42),
          target: new THREE.Vector3(0, spec.targetY + yOff + 0.08, faceZ * 0.55),
        };
      }
      return {
        pos: new THREE.Vector3(spec.cameraDist * 0.72, spec.cameraY + yOff, spec.cameraDist * 0.74),
        target,
      };
    };

    const clock = new THREE.Clock();
    let timerId = 0;
    let timerIsTimeout = false;
    let disposed = false;

    const bgDark = new THREE.Color('#0A1018');
    const bgSunset = new THREE.Color('#1F1218');
    const bgLight = new THREE.Color('#E8EEF5');

    const loadModel = (animal: ShivaAnimalState) => {
      if (modelGroup) {
        scene.remove(modelGroup);
        disposeObjectTree(modelGroup, sharedGeoSet);
        modelGroup = null;
      }
      const spec = getWildlifeSpec(animal);
      const built =
        buildShowcaseAnimalModel(animal.id, sharedGeos) || buildWildlifeModel(animal, sharedGeos);
      if (spec.isBird) {
        built.position.y = 0.56;
      }
      scene.add(built);
      modelGroup = built;
      currentAnimalId = animal.id;
      ringMat.color.set(spec.accentHex);
      ringMat.emissive.set(spec.accentHex);

      cameraGoal = computeCameraGoal(animal, cameraPresetRef.current.preset);
      userDragging = false;
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const an = activeAnimalRef.current;

      if (an && an.id !== currentAnimalId) {
        loadModel(an);
      }

      if (an && cameraPresetRef.current.nonce !== lastPresetNonce) {
        lastPresetNonce = cameraPresetRef.current.nonce;
        cameraGoal = computeCameraGoal(an, cameraPresetRef.current.preset);
        if (modelGroup) modelGroup.rotation.y = 0;
        userDragging = false;
      }

      const mood = themeRef.current;
      const targetBg = mood === 'dark' ? bgDark : mood === 'sunset' ? bgSunset : bgLight;
      (scene.background as THREE.Color).lerp(targetBg, 0.14);
      (scene.fog as THREE.Fog).color.copy(scene.background as THREE.Color);
      deckMat.map = mood === 'light' ? deckLight : deckDark;
      hemi.intensity = mood === 'dark' ? 0.96 : mood === 'sunset' ? 0.85 : 1.38;
      keyLight.color.set(mood === 'sunset' ? '#FDBA74' : '#FFF5E0');
      rimLight.color.set(mood === 'sunset' ? '#F43F5E' : '#7DD3FC');
      rimLight.intensity = mood === 'dark' ? 1.65 : mood === 'sunset' ? 2.1 : 1.1;
      moteMat.color.set(mood === 'sunset' ? '#FDE68A' : mood === 'light' ? '#3B82F6' : '#BAE6FD');

      for (let i = 0; i < moteCount; i++) {
        const s = moteSeeds[i];
        const a = s.ang + elapsed * s.spd * 0.45;
        dummy.position.set(
          Math.cos(a) * s.rad,
          s.y + Math.sin(elapsed * s.spd * 2.1 + i) * 0.12,
          Math.sin(a) * s.rad
        );
        dummy.scale.setScalar(s.sc * (actionRef.current ? 1.35 : 1));
        dummy.updateMatrix();
        moteMesh.setMatrixAt(i, dummy.matrix);
      }
      moteMesh.instanceMatrix.needsUpdate = true;

      if (modelGroup && an) {
        animateWildlifeModel(modelGroup, an, elapsed, gaitRef.current, actionRef.current);
        if (autoRotateRef.current && !userDragging) {
          modelGroup.rotation.y += dt * (actionRef.current ? 0.42 : 0.28);
        }
        const spec = getWildlifeSpec(an);
        if (spec.isBird) {
          modelGroup.position.y = 0.56 + Math.sin(elapsed * (actionRef.current ? 3.2 : 2.1)) * (actionRef.current ? 0.08 : 0.055);
        }
      }

      if (cameraGoal) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraGoal.pos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraGoal.pos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, cameraGoal.pos.z, 5.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, cameraGoal.target.x, 5.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, cameraGoal.target.y, 5.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, cameraGoal.target.z, 5.5, dt);
        if (camera.position.distanceTo(cameraGoal.pos) < 0.025) {
          cameraGoal = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      scheduleNextLoopFrame(renderer, isSoftwareGl, tick, (id, isT) => {
        timerId = id;
        timerIsTimeout = isT;
      });
    };

    const onResize = () => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || 720;
      const h = Math.max(280, mount.clientHeight || 480);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (activeAnimalRef.current) {
      loadModel(activeAnimalRef.current);
    }
    tick();

    return () => {
      disposed = true;
      window.removeEventListener('resize', onResize);
      if (timerIsTimeout) clearTimeout(timerId);
      else cancelAnimationFrame(timerId);
      controls.dispose();
      if (modelGroup) disposeObjectTree(modelGroup, sharedGeoSet);
      disposeObjectTree(dioramaGroup);
      moteGeo.dispose();
      moteMat.dispose();
      disposeSharedWildlifeGeometries(sharedGeos);
      deckDark.dispose();
      deckLight.dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  if (!activeAnimal) return null;
  const spec = getWildlifeSpec(activeAnimal);
  const bonusLoc = BONUS_TRANSLATIONS[activeAnimal.id];
  const locSpec = bonusLoc
    ? {
        title: bonusLoc.title[lang],
        subtitle: bonusLoc.sub[lang],
        traits: bonusLoc.traits[lang],
      }
    : getLocalizedWildlifeText(
        activeAnimal.id,
        activeAnimal.species,
        spec.titleRu,
        spec.subtitleRu,
        spec.traits,
        lang
      );
  const speciesLabel = bonusLoc
    ? tr('Эксклюзив 3D', 'Онцгой 3D', 'Hero 3D')
    : SHIVA_SPECIES_LABELS[activeAnimal.species]?.[lang] || activeAnimal.species;
  const behaviorLabel = SHIVA_BEHAVIOR_LABELS[activeAnimal.behavior]?.[lang] || activeAnimal.behavior;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${tr('3D-модель', '3D загвар', '3D Model')}: ${locSpec.title}`}
    >
      <div className="relative w-full max-w-5xl rounded-2xl border border-[#262A33] bg-[#0A1018] text-white overflow-hidden shadow-2xl flex flex-col">
        {/* Minimal Top Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-white/10 bg-[#0F172A]">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-serif text-base sm:text-lg font-bold truncate">
                {locSpec.title}
              </span>
              {activeAnimal.temperament === 'potentially_dangerous' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[11px] font-medium shrink-0">
                  <ShieldAlert className="w-3 h-3" /> {tr('Хищник', 'Махчин', 'Predator')}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-300 truncate">
              {speciesLabel} · {locSpec.subtitle} ·{' '}
              {activeAnimal.alive
                ? `${behaviorLabel} (${activeAnimal.hp}/${activeAnimal.maxHp} HP)`
                : tr('Восстанавливается', 'Сэргэж байна', 'Respawning')}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Закрыть просмотр 3D-модели', '3D загвар харахыг хаах', 'Close 3D model view')}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dedicated Unobstructed 3D Viewport */}
        <div className="relative w-full h-[390px] sm:h-[480px]">
          <div ref={mountRef} className="w-full h-full" />

          {/* Unified Bottom Control Dock (solid dark surface, zero backdrop-blur over WebGL) */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[95%] flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 rounded-xl border border-white/15 bg-[#0F172A]/95 text-xs">
            <button
              type="button"
              onClick={() => selectAnyAnimal(allAnimals[(selectedIndex - 1 + allAnimals.length) % allAnimals.length].id)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              title={tr('Предыдущее животное', 'Өмнөх амьтан', 'Previous animal')}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-[11px] text-slate-300 tabular-nums px-0.5">
              {selectedIndex + 1}/{allAnimals.length}
            </span>
            <button
              type="button"
              onClick={() => selectAnyAnimal(allAnimals[(selectedIndex + 1) % allAnimals.length].id)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              title={tr('Следующее животное', 'Дараагийн амьтан', 'Next animal')}
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <span className="h-4 w-px bg-white/15" />

            {(
              [
                ['hero', '3/4'],
                ['side', tr('Профиль', 'Хажуугаас', 'Side')],
                ['front', tr('Анфас', 'Урдаас', 'Front')],
                ['portrait', tr('Портрет', 'Хөрөг', 'Close-up')],
              ] as Array<[CameraAnglePreset, string]>
            ).map(([preset, label]) => (
              <button
                key={preset}
                type="button"
                onClick={() => applyCameraPreset(preset)}
                className={`px-2 py-1 rounded-lg cursor-pointer transition-colors flex items-center gap-1 ${
                  cameraPreset === preset
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-white/10 hover:bg-white/20 text-slate-200'
                }`}
              >
                {preset === 'portrait' && <Focus className="w-3 h-3" />}
                <span>{label}</span>
              </button>
            ))}

            <span className="h-4 w-px bg-white/15" />

            <button
              type="button"
              onClick={() => setAnimateGait((v) => !v)}
              className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 flex items-center gap-1 cursor-pointer"
              title={tr('Анимация походки/полёта', 'Алхаа/нислэгийн хөдөлгөөн', 'Toggle gait/flight animation')}
            >
              {animateGait ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {animateGait ? tr('Движение', 'Хөдөлгөөн', 'Animate') : tr('Покой', 'Зогсоол', 'Idle')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActionBurst((v) => !v)}
              className={`px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors ${
                actionBurst
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'bg-white/10 hover:bg-white/20 text-amber-300'
              }`}
              title={tr('Рывок / Голос / Взмах', 'Довтлох / Дуу / Дэвэлт', 'Action Burst')}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tr('Порыв', 'Эрч', 'Action')}</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className={`px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer ${
                autoRotate ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-300 hover:bg-white/20'
              }`}
              title={tr('Автоповорот подиума', 'Тавцан авто эргэлт', 'Auto-rotate turntable')}
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() =>
                setStudioMood((m) => (m === 'dark' ? 'sunset' : m === 'sunset' ? 'light' : 'dark'))
              }
              className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 flex items-center gap-1 cursor-pointer"
              title={tr('Сменить освещение', 'Гэрэлтүүлэг солих', 'Toggle studio lighting')}
            >
              {studioMood === 'light' ? (
                <Moon className="w-3.5 h-3.5" />
              ) : (
                <Sun className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {studioMood === 'dark'
                  ? tr('Студия', 'Студи', 'Studio')
                  : studioMood === 'sunset'
                  ? tr('Закат', 'Жаргах нар', 'Sunset')
                  : tr('Свет', 'Гэрэлтэй', 'Light')}
              </span>
            </button>
          </div>
        </div>

        {/* Species Traits & Quick Selector Strip */}
        <div className="px-4 sm:px-5 py-3 border-t border-white/10 bg-[#0F172A] space-y-2.5">
          <div className="flex flex-wrap gap-2 text-[11px] text-slate-300">
            {locSpec.traits.map((trait) => (
              <span
                key={trait}
                className="px-2.5 py-1 rounded-md border border-white/12 bg-white/[0.05]"
              >
                {trait}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {allAnimals.map((an) => {
              const active = an.id === activeAnimal.id;
              const bTr = BONUS_TRANSLATIONS[an.id];
              const pillLabel = bTr
                ? bTr.title[lang]
                : getLocalizedWildlifeText(an.id, an.species, an.name, '', [], lang).title;
              return (
                <button
                  key={an.id}
                  type="button"
                  onClick={() => selectAnyAnimal(an.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                    active
                      ? 'bg-[#1D4ED8] border-[#3B82F6] text-white'
                      : bTr
                      ? 'bg-amber-500/15 border-amber-400/40 text-amber-200 hover:bg-amber-500/25'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/15'
                  }`}
                >
                  {pillLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
