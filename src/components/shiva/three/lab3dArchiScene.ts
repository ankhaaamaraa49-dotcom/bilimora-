import * as THREE from 'three';
import {
  createDegreeDialTexture,
  createEarthTexturePack,
  createGlowSpriteTexture,
  disposeObjectTree,
} from './shiva3dShared.ts';
import type { Archi3DSimSpec } from '../../../utils/archiLab3dEngine.ts';
import type { Language } from '../../../i18n/translations.ts';

export interface Archi3DSceneInstance {
  group: THREE.Group;
  cameraPos: THREE.Vector3;
  cameraTarget: THREE.Vector3;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

function createTextSprite(
  text: string,
  subtext: string | undefined,
  accentHex: string,
  scale = 1.0
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = subtext ? 128 : 88;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Crisp dark rounded plate
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    const r = 18;
    const w = 492;
    const h = canvas.height - 16;
    ctx.beginPath();
    ctx.roundRect(10, 8, w, h, r);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(text.slice(0, 26), 256, subtext ? 54 : 56);

    if (subtext) {
      ctx.fillStyle = accentHex;
      ctx.font = 'bold 24px monospace';
      ctx.fillText(subtext.slice(0, 32), 256, 94);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.65 * scale, (subtext ? 0.42 : 0.29) * scale, 1);
  return sprite;
}

function createSunPlasmaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#EA580C');
    grad.addColorStop(0.5, '#F59E0B');
    grad.addColorStop(1, '#DC2626');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    for (let i = 0; i < 420; i++) {
      const x = (i * 89) % 512;
      const y = (i * 47) % 256;
      const r = 6 + (i % 18);
      const rg = ctx.createRadialGradient(x, y, 1, x, y, r);
      rg.addColorStop(0, i % 3 === 0 ? 'rgba(255, 251, 235, 0.85)' : 'rgba(254, 215, 170, 0.52)');
      rg.addColorStop(0.6, 'rgba(249, 115, 22, 0.28)');
      rg.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function createPlanetBandTexture(label: string, baseHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 256);
    const l = label.toLowerCase();
    if (l.includes('лун') || l.includes('сар') || l.includes('moon') || l.includes('меркури') || l.includes('буд') || l.includes('mercury')) {
      for (let i = 0; i < 160; i++) {
        const x = (i * 73) % 512;
        const y = (i * 59) % 256;
        const r = 4 + (i % 16);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(71, 85, 105, 0.42)' : 'rgba(241, 245, 249, 0.22)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (l.includes('юпитер') || l.includes('бархасбадь') || l.includes('jupiter') || l.includes('сатурн') || l.includes('санчир') || l.includes('saturn')) {
      const bands = (l.includes('юпитер') || l.includes('бархасбадь') || l.includes('jupiter'))
        ? ['#B45309', '#FDE68A', '#92400E', '#FDBA74', '#78350F', '#FEF3C7']
        : ['#EAB308', '#FEF08A', '#CA8A04', '#FEF9C3', '#A16207'];
      for (let y = 0; y < 256; y += 16) {
        ctx.fillStyle = bands[(y / 16) % bands.length];
        ctx.globalAlpha = 0.72;
        ctx.fillRect(0, y, 512, 16);
      }
      ctx.globalAlpha = 1;
      if (l.includes('юпитер') || l.includes('бархасбадь') || l.includes('jupiter')) {
        ctx.fillStyle = 'rgba(185, 28, 28, 0.72)';
        ctx.beginPath();
        ctx.ellipse(310, 160, 32, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Mars/Venus/Neptune subtle atmospheric swirls
      for (let i = 0; i < 40; i++) {
        const y = (i * 23) % 256;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.16)';
        ctx.fillRect(0, y, 512, 10 + (i % 14));
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarfield(): THREE.Points {
  const count = 900;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const tint = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const r = 10 + ((i * 37) % 100) * 0.14;
    const theta = ((i * 137.5) % 360) * (Math.PI / 180);
    const phi = Math.acos(1 - 2 * (((i * 29) % 100) / 100));
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const pick = i % 5;
    tint.setHex(pick === 0 ? 0xbfdbfe : pick === 1 ? 0xfef3c7 : 0xf8fafc);
    colors[i * 3] = tint.r;
    colors[i * 3 + 1] = tint.g;
    colors[i * 3 + 2] = tint.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.08,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
  });
  return new THREE.Points(geo, mat);
}

function createAtmosphereHalo(radius: number, hexColor: number): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.13, 28, 28),
    new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(hexColor) } },
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec3 vNormal;
        void main() {
          float rim = pow(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
          gl_FragColor = vec4(uColor, clamp(rim * 0.9, 0.0, 0.72));
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    })
  );
}

function buildAstronomyScene(
  spec: Archi3DSimSpec,
  renderer: THREE.WebGLRenderer,
  lang: Language = 'ru'
): Archi3DSceneInstance {
  const group = new THREE.Group();
  const stars = createStarfield();
  group.add(stars);

  const p = spec.params;
  const rA = p.bodyARadius ?? 0.7;
  const rB = p.bodyBRadius ?? 0.24;
  const labelA = p.bodyALabel ?? (lang === 'mn' ? 'Нар' : lang === 'en' ? 'Sun' : 'Солнце');
  const labelB = p.bodyBLabel ?? (lang === 'mn' ? 'Дэлхий' : lang === 'en' ? 'Earth' : 'Земля');
  const isSunA = /солн|нар|sun/i.test(labelA);
  const isEarthA = /земл|дэлхи|earth/i.test(labelA);
  const isEarthB = /земл|дэлхи|earth/i.test(labelB);

  const orbitR = 2.65;
  const glowTex = createGlowSpriteTexture();

  // Body A (center-left slightly for dramatic composition)
  const bodyAGroup = new THREE.Group();
  bodyAGroup.position.set(-1.35, 1.35, 0);

  let sunTex: THREE.CanvasTexture | null = null;
  let earthCloudsA: THREE.Mesh | null = null;
  let earthCloudsB: THREE.Mesh | null = null;

  if (isSunA) {
    sunTex = createSunPlasmaTexture();
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(rA, 40, 40),
      new THREE.MeshBasicMaterial({ map: sunTex })
    );
    bodyAGroup.add(sunMesh);

    const corona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    corona.scale.setScalar(rA * 3.4);
    bodyAGroup.add(corona);

    const sunLight = new THREE.PointLight(0xfff1d6, 3.6, 18, 1.4);
    bodyAGroup.add(sunLight);
  } else if (isEarthA) {
    const pack = createEarthTexturePack(renderer);
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(rA, 40, 40),
      new THREE.MeshStandardMaterial({
        map: pack.map,
        roughnessMap: pack.roughnessMap,
        bumpMap: pack.bumpMap,
        bumpScale: 0.018,
      })
    );
    earthCloudsA = new THREE.Mesh(
      new THREE.SphereGeometry(rA * 1.022, 36, 36),
      new THREE.MeshStandardMaterial({ map: pack.cloudsMap, transparent: true, opacity: 0.72, depthWrite: false })
    );
    bodyAGroup.add(earth, earthCloudsA, createAtmosphereHalo(rA, 0x38bdf8));
  } else {
    const tex = createPlanetBandTexture(labelA, p.bodyAColor ?? '#64748B');
    bodyAGroup.add(new THREE.Mesh(new THREE.SphereGeometry(rA, 36, 36), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 })));
  }

  const starSub = lang === 'mn' ? 'G2V од' : lang === 'en' ? 'G2V Star' : 'Звезда G2V';
  const spriteA = createTextSprite(labelA, isSunA ? starSub : undefined, '#F59E0B', 0.78);
  spriteA.position.set(0, rA + 0.36, 0);
  bodyAGroup.add(spriteA);
  group.add(bodyAGroup);

  // Body B
  const bodyBGroup = new THREE.Group();
  bodyBGroup.position.set(-1.35 + orbitR, 1.35, 0);

  if (isEarthB) {
    const pack = createEarthTexturePack(renderer);
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(rB, 36, 36),
      new THREE.MeshStandardMaterial({
        map: pack.map,
        roughnessMap: pack.roughnessMap,
        bumpMap: pack.bumpMap,
        bumpScale: 0.015,
      })
    );
    earthCloudsB = new THREE.Mesh(
      new THREE.SphereGeometry(rB * 1.025, 32, 32),
      new THREE.MeshStandardMaterial({ map: pack.cloudsMap, transparent: true, opacity: 0.72, depthWrite: false })
    );
    bodyBGroup.add(earth, earthCloudsB, createAtmosphereHalo(rB, 0x60a5fa));
  } else {
    const tex = createPlanetBandTexture(labelB, p.bodyBColor ?? '#94A3B8');
    bodyBGroup.add(new THREE.Mesh(new THREE.SphereGeometry(rB, 36, 36), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 })));
    if (/сатурн|санчир|saturn/i.test(labelB)) {
      const satRing = new THREE.Mesh(
        new THREE.RingGeometry(rB * 1.35, rB * 2.25, 48),
        new THREE.MeshStandardMaterial({ color: 0xfde68a, transparent: true, opacity: 0.68, side: THREE.DoubleSide })
      );
      satRing.rotation.x = Math.PI * 0.42;
      bodyBGroup.add(satRing);
    }
  }

  const millionKm = lang === 'mn' ? 'сая км' : lang === 'en' ? 'M km' : 'млн км';
  const kmUnit = lang === 'en' ? 'km' : 'км';
  const locale = lang === 'mn' ? 'mn-MN' : lang === 'en' ? 'en-US' : 'ru-RU';
  const distLabel = p.distanceKm
    ? p.distanceKm > 1e6
      ? `${(p.distanceKm / 1e6).toFixed(1)} ${millionKm}`
      : `${Math.round(p.distanceKm).toLocaleString(locale)} ${kmUnit}`
    : undefined;
  const spriteB = createTextSprite(labelB, distLabel, '#60A5FA', 0.78);
  spriteB.position.set(0, rB + 0.36, 0);
  bodyBGroup.add(spriteB);
  group.add(bodyBGroup);

  // Orbital Track Ring around Body A
  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(orbitR, 0.008, 10, 96),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.36 })
  );
  orbitRing.rotation.x = Math.PI / 2;
  orbitRing.position.copy(bodyAGroup.position);
  orbitRing.visible = p.showOrbit !== false;
  group.add(orbitRing);

  // Measurement Beam Ruler + Traveling Photon Pulse
  const rulerLineGeo = new THREE.BufferGeometry().setFromPoints([
    bodyAGroup.position.clone().add(new THREE.Vector3(rA * 0.9, 0, 0)),
    bodyBGroup.position.clone().sub(new THREE.Vector3(rB * 0.9, 0, 0)),
  ]);
  const rulerLine = new THREE.Line(
    rulerLineGeo,
    new THREE.LineDashedMaterial({ color: 0x7dd3fc, dashSize: 0.1, gapSize: 0.06, transparent: true, opacity: 0.65 })
  );
  rulerLine.computeLineDistances();
  group.add(rulerLine);

  const photonGroup = new THREE.Group();
  const photonCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  const photonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex, color: 0x38bdf8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  photonHalo.scale.setScalar(0.32);
  photonGroup.add(photonCore, photonHalo);
  group.add(photonGroup);

  const minU = lang === 'mn' ? 'мин' : lang === 'en' ? 'm' : 'м';
  const secU = lang === 'en' ? 's' : 'с';
  const midBadge = createTextSprite(
    distLabel || (lang === 'mn' ? 'Зай' : lang === 'en' ? 'Distance' : 'Расстояние'),
    p.lightTimeSeconds
      ? `c · ${
          p.lightTimeSeconds >= 60
            ? `${Math.floor(p.lightTimeSeconds / 60)}${minU} ${Math.round(p.lightTimeSeconds % 60)}${secU}`
            : `${p.lightTimeSeconds.toFixed(2)}${secU}`
        }`
      : undefined,
    '#38BDF8',
    0.72
  );
  midBadge.position.set(0, 0.72, 0.05);
  group.add(midBadge);

  return {
    group,
    cameraPos: new THREE.Vector3(0.2, 2.3, 4.9),
    cameraTarget: new THREE.Vector3(0, 1.32, 0),
    update: (dt, elapsed) => {
      stars.rotation.y += dt * 0.015;
      bodyAGroup.rotation.y += dt * 0.18;
      bodyBGroup.rotation.y += dt * 0.42;
      if (sunTex) sunTex.offset.x += dt * 0.04;
      if (earthCloudsA) earthCloudsA.rotation.y += dt * 0.14;
      if (earthCloudsB) earthCloudsB.rotation.y += dt * 0.22;

      const t = (elapsed * 0.48) % 1;
      const startX = bodyAGroup.position.x + rA * 0.95;
      const endX = bodyBGroup.position.x - rB * 0.95;
      photonGroup.position.set(startX + (endX - startX) * t, 1.35, 0);
      photonHalo.scale.setScalar(0.28 + Math.sin(elapsed * 8) * 0.05);
    },
    dispose: () => disposeObjectTree(group),
  };
}

function buildFreeFallScene(spec: Archi3DSimSpec, lang: Language = 'ru'): Archi3DSceneInstance {
  const group = new THREE.Group();
  const h = spec.params.dropHeightM ?? 20;
  const g1 = spec.params.g1Ms2 ?? 9.81;
  const g2 = spec.params.g2Ms2 ?? 1.62;
  const w1 = spec.params.world1Label ?? (lang === 'mn' ? 'Дэлхий' : lang === 'en' ? 'Earth' : 'Земля');
  const w2 = spec.params.world2Label ?? (lang === 'mn' ? 'Сар' : lang === 'en' ? 'Moon' : 'Луна');

  const towerH = 2.6;
  const t1Max = Math.sqrt((2 * h) / g1);
  const t2Max = Math.sqrt((2 * h) / g2);
  const cycleSec = Math.max(t1Max, t2Max) + 1.0;

  const matAlu = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.85 });
  const padColors = [0x15803d, /марс|ангараг|mars/i.test(w2) ? 0xb45309 : 0x64748b];

  const balls: THREE.Mesh[] = [];
  const ripples: THREE.Mesh[] = [];
  [-1.1, 1.1].forEach((tx, idx) => {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.74, 0.14, 32),
      new THREE.MeshStandardMaterial({ color: padColors[idx], roughness: 0.85 })
    );
    pad.position.set(tx, 0.07, 0);
    group.add(pad);

    // Twin precision drop rails
    [-0.24, 0.24].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, towerH, 0.04), matAlu);
      rail.position.set(tx + rx, 0.14 + towerH / 2, -0.18);
      group.add(rail);
    });
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, 0.28), matAlu);
    crossbar.position.set(tx, 0.14 + towerH, -0.06);
    group.add(crossbar);

    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 28, 28),
      new THREE.MeshStandardMaterial({
        color: idx === 0 ? 0x38bdf8 : 0xf59e0b,
        emissive: idx === 0 ? 0x0284c7 : 0xb45309,
        emissiveIntensity: 0.25,
        roughness: 0.2,
        metalness: 0.75,
      })
    );
    ball.position.set(tx, 0.14 + towerH - 0.18, 0);
    group.add(ball);
    balls.push(ball);

    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.24, 32),
      new THREE.MeshBasicMaterial({ color: idx === 0 ? 0x38bdf8 : 0xf59e0b, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.set(tx, 0.15, 0);
    group.add(ripple);
    ripples.push(ripple);

    const gUnit = lang === 'en' ? 'm/s²' : 'м/с²';
    const lbl = createTextSprite(
      idx === 0 ? w1 : w2,
      `g = ${(idx === 0 ? g1 : g2).toFixed(2)} ${gUnit}`,
      idx === 0 ? '#38BDF8' : '#F59E0B',
      0.72
    );
    lbl.position.set(tx, 0.14 + towerH + 0.42, 0);
    group.add(lbl);
  });

  return {
    group,
    cameraPos: new THREE.Vector3(0, 1.85, 4.9),
    cameraTarget: new THREE.Vector3(0, 1.45, 0),
    update: (_dt, elapsed) => {
      const tCycle = elapsed % cycleSec;
      const topY = 0.14 + towerH - 0.2;
      const botY = 0.3;
      const gArr = [g1, g2];
      const maxArr = [t1Max, t2Max];

      balls.forEach((b, i) => {
        const ti = Math.min(tCycle, maxArr[i]);
        const frac = (0.5 * gArr[i] * ti * ti) / h;
        b.position.y = topY - (topY - botY) * Math.min(1, frac);

        const impactAge = tCycle - maxArr[i];
        const mat = ripples[i].material as THREE.MeshBasicMaterial;
        if (impactAge >= 0 && impactAge < 0.75) {
          const s = 1 + impactAge * 2.2;
          ripples[i].scale.setScalar(s);
          mat.opacity = Math.max(0, 0.85 * (1 - impactAge / 0.75));
        } else {
          mat.opacity = 0;
        }
      });
    },
    dispose: () => disposeObjectTree(group),
  };
}

function buildAtomicBohrScene(spec: Archi3DSimSpec, lang: Language = 'ru'): Archi3DSceneInstance {
  const group = new THREE.Group();
  const center = new THREE.Group();
  center.position.set(0, 1.45, 0);
  group.add(center);

  const z = spec.params.atomicNumber ?? 79;
  const shells = spec.params.shells ?? [2, 8, 18, 32, 18, 1];
  const sym = spec.params.elementSymbol ?? 'Au';
  const nameRu = spec.params.elementNameRu ?? (lang === 'mn' ? 'Алт' : lang === 'en' ? 'Gold' : 'Золото');

  // Clustered multi-nucleon core (protons + neutrons)
  const nucleonCount = Math.min(54, Math.max(8, z));
  const protonMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25, metalness: 0.4, emissive: 0x991b1b, emissiveIntensity: 0.3 });
  const neutronMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.65 });
  const nucGeo = new THREE.SphereGeometry(0.068, 14, 14);
  const coreGroup = new THREE.Group();
  for (let i = 0; i < nucleonCount; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / nucleonCount);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const rad = 0.08 + ((i * 17) % 10) * 0.017;
    const m = new THREE.Mesh(nucGeo, i % 2 === 0 ? protonMat : neutronMat);
    m.position.set(rad * Math.sin(phi) * Math.cos(theta), rad * Math.cos(phi), rad * Math.sin(phi) * Math.sin(theta));
    coreGroup.add(m);
  }
  const coreGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: createGlowSpriteTexture(), color: 0xf97316, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  coreGlow.scale.setScalar(1.05);
  coreGroup.add(coreGlow);
  center.add(coreGroup);

  const shellGroups: Array<{ grp: THREE.Group; speed: number }> = [];
  const eGeo = new THREE.SphereGeometry(0.044, 14, 14);
  const eMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  shells.forEach((count, sIdx) => {
    const radius = 0.62 + sIdx * 0.29;
    const sg = new THREE.Group();
    sg.rotation.x = (sIdx * 0.42) - 0.5;
    sg.rotation.y = sIdx * 0.65;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.0085, 8, 72),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.34 })
    );
    sg.add(ring);

    const drawCount = Math.min(count, 18);
    for (let j = 0; j < drawCount; j++) {
      const a = (j / drawCount) * Math.PI * 2;
      const e = new THREE.Mesh(eGeo, eMat);
      e.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      sg.add(e);
    }
    center.add(sg);
    shellGroups.push({ grp: sg, speed: 1.55 / (1 + sIdx * 0.45) });
  });

  const badge = createTextSprite(`${nameRu} (${sym})`, `Z = ${z} · e⁻: ${shells.join('-')}`, '#38BDF8', 0.85);
  badge.position.set(0, 2.75, 0);
  group.add(badge);

  return {
    group,
    cameraPos: new THREE.Vector3(0, 2.0, 5.1),
    cameraTarget: new THREE.Vector3(0, 1.48, 0),
    update: (dt) => {
      coreGroup.rotation.y += dt * 0.7;
      coreGroup.rotation.x += dt * 0.3;
      shellGroups.forEach((s, i) => {
        s.grp.rotation.z += dt * s.speed * (i % 2 === 0 ? 1 : -1);
      });
    },
    dispose: () => disposeObjectTree(group),
  };
}

function buildOpticsPrismScene(renderer: THREE.WebGLRenderer, lang: Language = 'ru'): Archi3DSceneInstance {
  const group = new THREE.Group();

  // Optical bench rail + turntable pedestal
  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 0.14, 1.3),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.5 })
  );
  rail.position.set(0, 0.35, 0);
  group.add(rail);

  const dial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.72, 0.08, 40),
    new THREE.MeshStandardMaterial({ map: createDegreeDialTexture(renderer), roughness: 0.35, metalness: 0.75 })
  );
  dial.position.set(-0.2, 0.46, 0);
  group.add(dial);

  // Beveled Equilateral Triangular Glass Prism
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.86);
  shape.lineTo(-0.78, -0.46);
  shape.lineTo(0.78, -0.46);
  shape.closePath();
  const prismGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.9,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 4,
  });
  prismGeo.center();
  const prism = new THREE.Mesh(
    prismGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.42,
      ior: 1.52,
      side: THREE.DoubleSide,
    })
  );
  prism.position.set(-0.2, 1.24, 0);
  prism.rotation.y = Math.PI / 2;
  group.add(prism);

  // White Light Laser Emitter
  const emitter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.1, 0.52, 20),
    new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.22, metalness: 0.9 })
  );
  emitter.rotation.z = Math.PI / 2;
  emitter.position.set(-2.05, 1.22, 0);
  group.add(emitter);

  // Incoming white beam
  const inBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 1.55, 12),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
  );
  inBeam.rotation.z = Math.PI / 2 - 0.18;
  inBeam.position.set(-1.12, 1.32, 0);
  group.add(inBeam);

  // 7-Wavelength Dispersed Rainbow Fan exiting Prism
  const spectrumColors = [0xef4444, 0xf97316, 0xeab308, 0x22c55e, 0x06b6d4, 0x3b82f6, 0x8b5cf6];
  spectrumColors.forEach((hex, idx) => {
    const angle = -0.14 - idx * 0.068;
    const len = 2.05;
    const ray = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.026, len, 10),
      new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ray.rotation.z = Math.PI / 2 + angle;
    ray.position.set(0.28 + Math.cos(angle) * (len / 2), 1.26 + Math.sin(angle) * (len / 2), (idx - 3) * 0.03);
    group.add(ray);

    // Glowing rainbow spot on screen
    const spot = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.14, 0.24),
      new THREE.MeshBasicMaterial({ color: hex, blending: THREE.AdditiveBlending })
    );
    spot.position.set(2.18, 1.28 + Math.sin(angle) * 2.02, 0);
    group.add(spot);
  });

  // Projection Screen
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 1.65, 1.1),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })
  );
  screen.position.set(2.22, 1.22, 0);
  group.add(screen);

  const label = createTextSprite(
    lang === 'mn' ? 'Гэрлийн дисперс' : lang === 'en' ? 'Light Dispersion' : 'Дисперсия света',
    lang === 'mn'
      ? 'n_ягаан > n_улаан (Снеллийн хууль)'
      : lang === 'en'
      ? 'n_violet > n_red (Snell’s Law)'
      : 'n_фиол > n_красн (Закон Снеллиуса)',
    '#A855F7',
    0.78
  );
  label.position.set(0, 2.52, 0);
  group.add(label);

  return {
    group,
    cameraPos: new THREE.Vector3(0, 2.15, 4.9),
    cameraTarget: new THREE.Vector3(0.05, 1.18, 0),
    update: (_dt, elapsed) => {
      prism.rotation.y = Math.PI / 2 + Math.sin(elapsed * 0.45) * 0.08;
    },
    dispose: () => disposeObjectTree(group),
  };
}

function buildElectrostaticsScene(spec: Archi3DSimSpec, lang: Language = 'ru'): Archi3DSceneInstance {
  const group = new THREE.Group();
  const q1 = spec.params.q1MicroC ?? 4;
  const q2 = spec.params.q2MicroC ?? -2;

  const leftPos = new THREE.Vector3(-1.35, 1.38, 0);
  const rightPos = new THREE.Vector3(1.35, 1.38, 0);

  // Insulating stands
  [leftPos, rightPos].forEach((pos, idx) => {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.14, 1.15, 20),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.5 })
    );
    col.position.set(pos.x, 0.62, pos.z);
    group.add(col);

    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 32, 32),
      new THREE.MeshStandardMaterial({
        color: idx === 0 ? (q1 >= 0 ? 0xef4444 : 0x3b82f6) : q2 >= 0 ? 0xef4444 : 0x3b82f6,
        emissive: idx === 0 ? 0x991b1b : 0x1d4ed8,
        emissiveIntensity: 0.32,
        roughness: 0.18,
        metalness: 0.72,
      })
    );
    sphere.position.copy(pos);
    group.add(sphere);

    const ucUnit = lang === 'en' ? 'µC' : 'мкКл';
    const tag = createTextSprite(
      idx === 0 ? `q₁ = ${q1 >= 0 ? '+' : ''}${q1} ${ucUnit}` : `q₂ = ${q2 >= 0 ? '+' : ''}${q2} ${ucUnit}`,
      undefined,
      idx === 0 ? '#EF4444' : '#3B82F6',
      0.66
    );
    tag.position.set(pos.x, 2.02, 0);
    group.add(tag);
  });

  // 12 Smooth 3D Dipole Field Lines + Traveling Test Charge Beads
  const beads: Array<{ mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; offset: number }> = [];
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.52 });
  const beadGeo = new THREE.SphereGeometry(0.036, 10, 10);
  const beadMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const spread = 0.75 + (i % 3) * 0.45;
    const c1 = new THREE.Vector3(-0.65, 1.38 + Math.cos(angle) * spread, Math.sin(angle) * spread);
    const c2 = new THREE.Vector3(0.65, 1.38 + Math.cos(angle) * spread, Math.sin(angle) * spread);
    const curve = new THREE.CatmullRomCurve3([leftPos.clone(), c1, c2, rightPos.clone()]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.008, 6, false), lineMat);
    group.add(tube);

    const bead = new THREE.Mesh(beadGeo, beadMat);
    group.add(bead);
    beads.push({ mesh: bead, curve, offset: (i * 0.17) % 1 });
  }

  return {
    group,
    cameraPos: new THREE.Vector3(0, 2.0, 4.9),
    cameraTarget: new THREE.Vector3(0, 1.36, 0),
    update: (_dt, elapsed) => {
      beads.forEach((b) => {
        const t = (elapsed * 0.45 + b.offset) % 1;
        b.curve.getPointAt(t, b.mesh.position);
      });
    },
    dispose: () => disposeObjectTree(group),
  };
}

function buildChemicalMoleculeScene(spec: Archi3DSimSpec, lang: Language = 'ru'): Archi3DSceneInstance {
  const group = new THREE.Group();
  const mol = new THREE.Group();
  mol.position.set(0, 1.48, 0);
  group.add(mol);

  const atoms = spec.params.atoms ?? [
    { el: 'O', x: 0, y: 0.25, z: 0, color: '#EF4444', r: 0.36 },
    { el: 'H', x: -0.68, y: -0.26, z: 0, color: '#F8FAFC', r: 0.21 },
    { el: 'H', x: 0.68, y: -0.26, z: 0, color: '#F8FAFC', r: 0.21 },
  ];
  const bonds = spec.params.bonds ?? [[0, 1], [0, 2]];

  atoms.forEach((a) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(a.r, 36, 36),
      new THREE.MeshPhysicalMaterial({
        color: a.color,
        roughness: 0.14,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      })
    );
    mesh.position.set(a.x, a.y, a.z);
    mol.add(mesh);

    const sym = createTextSprite(a.el, undefined, a.color, 0.32);
    sym.position.set(a.x, a.y + a.r + 0.16, a.z);
    mol.add(sym);
  });

  const bondMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.85 });
  const up = new THREE.Vector3(0, 1, 0);
  bonds.forEach(([i, j]) => {
    const a = atoms[i];
    const b = atoms[j];
    if (!a || !b) return;
    const va = new THREE.Vector3(a.x, a.y, a.z);
    const vb = new THREE.Vector3(b.x, b.y, b.z);
    const dir = vb.clone().sub(va);
    const len = dir.length();
    if (len < 0.001) return;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 18), bondMat);
    cyl.position.copy(va).addScaledVector(dir, 0.5);
    cyl.quaternion.setFromUnitVectors(up, dir.normalize());
    mol.add(cyl);
  });

  // Holographic base calibration ring
  const holoRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.012, 10, 72),
    new THREE.MeshBasicMaterial({ color: 0x14b8a6, transparent: true, opacity: 0.38 })
  );
  holoRing.rotation.x = Math.PI / 2;
  holoRing.position.set(0, 0.58, 0);
  group.add(holoRing);

  const label = createTextSprite(
    spec.params.moleculeFormula || (lang === 'mn' ? 'Молекул' : lang === 'en' ? 'Molecule' : 'Молекула'),
    spec.title,
    '#14B8A6',
    0.78
  );
  label.position.set(0, 2.55, 0);
  group.add(label);

  return {
    group,
    cameraPos: new THREE.Vector3(0, 1.95, 3.85),
    cameraTarget: new THREE.Vector3(0, 1.44, 0),
    update: (dt, elapsed) => {
      mol.rotation.y += dt * 0.55;
      mol.position.y = 1.48 + Math.sin(elapsed * 1.4) * 0.06;
      holoRing.rotation.z += dt * 0.25;
    },
    dispose: () => disposeObjectTree(group),
  };
}

export function buildArchi3DExperimentScene(
  spec: Archi3DSimSpec,
  renderer: THREE.WebGLRenderer,
  lang: Language = 'ru'
): Archi3DSceneInstance {
  switch (spec.archetype) {
    case 'astronomy_distance':
      return buildAstronomyScene(spec, renderer, lang);
    case 'free_fall_gravity':
      return buildFreeFallScene(spec, lang);
    case 'atomic_bohr':
      return buildAtomicBohrScene(spec, lang);
    case 'optics_prism':
      return buildOpticsPrismScene(renderer, lang);
    case 'electrostatics_coulomb':
      return buildElectrostaticsScene(spec, lang);
    case 'chemical_molecule':
      return buildChemicalMoleculeScene(spec, lang);
    default:
      return buildAstronomyScene(spec, renderer, lang);
  }
}
