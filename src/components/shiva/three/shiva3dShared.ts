import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function createShivaStudioRenderer(container: HTMLElement): {
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  envMap: THREE.Texture;
  cleanupEnv: () => void;
} {
  const isSoftwareGl = detectSoftwareWebGL();
  const width = Math.max(container.clientWidth || 640, 320);
  const height = Math.max(container.clientHeight || 420, 260);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
  roomEnv.dispose();
  pmremGenerator.dispose();

  return {
    renderer,
    isSoftwareGl,
    envMap: envTarget.texture,
    cleanupEnv: () => envTarget.dispose(),
  };
}

export function scheduleNextLoopFrame(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  tickFn: () => void,
  setTimerRef: (id: number, isTimeout: boolean) => void
): void {
  if (!isSoftwareGl) {
    const rafId = requestAnimationFrame(tickFn);
    setTimerRef(rafId, false);
    return;
  }
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (typeof gl.fenceSync !== 'function') {
    const tid = window.setTimeout(tickFn, 80);
    setTimerRef(tid, true);
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
    if (state === gl.UNSIGNALED) {
      const tid = window.setTimeout(poll, 5);
      setTimerRef(tid, true);
    } else {
      if (sync) gl.deleteSync(sync);
      const tid = window.setTimeout(tickFn, 80);
      setTimerRef(tid, true);
    }
  };
  const tid = window.setTimeout(poll, 5);
  setTimerRef(tid, true);
}

export function createRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.32)');
    grad.addColorStop(0.5, 'rgba(15, 23, 42, 0.14)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLabDeckTexture(renderer: THREE.WebGLRenderer, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle radial architectural shading
    const bgGrad = ctx.createRadialGradient(512, 512, 40, 512, 512, 500);
    bgGrad.addColorStop(0, '#FFFFFF');
    bgGrad.addColorStop(0.75, '#F8FAFC');
    bgGrad.addColorStop(1, '#EFF6FF');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Fine coordinate grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    const step = 64;
    for (let i = 0; i <= 1024; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 1024);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(1024, i);
      ctx.stroke();
    }

    // Calibrated radial compass rings & degree ticks
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 2.5;
    [430, 320, 190].forEach((r) => {
      ctx.beginPath();
      ctx.arc(512, 512, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    for (let deg = 0; deg < 360; deg += 5) {
      const rad = (deg * Math.PI) / 180;
      const major = deg % 30 === 0;
      const rIn = major ? 412 : 422;
      const rOut = 434;
      ctx.lineWidth = major ? 2.4 : 1;
      ctx.globalAlpha = major ? 0.42 : 0.2;
      ctx.beginPath();
      ctx.moveTo(512 + Math.cos(rad) * rIn, 512 + Math.sin(rad) * rIn);
      ctx.lineTo(512 + Math.cos(rad) * rOut, 512 + Math.sin(rad) * rOut);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function createCircuitPanelTexture(
  renderer: THREE.WebGLRenderer,
  primaryHex: string,
  baseBg: string = '#F1F5F9'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseBg;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = primaryHex;
    ctx.globalAlpha = 0.58;
    ctx.lineWidth = 2;
    for (let y = 24; y < 240; y += 36) {
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(96, y);
      ctx.lineTo(120, y + 14);
      ctx.lineTo(240, y + 14);
      ctx.stroke();
      ctx.fillStyle = primaryHex;
      ctx.fillRect(14, y - 3, 6, 6);
      ctx.fillRect(236, y + 11, 6, 6);
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function createCorticalBumpTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 512, 512);
    // Primary deep sulci & gyri folds
    for (let k = 0; k < 140; k++) {
      const startX = (k * 73) % 512;
      const startY = (k * 137) % 512;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      let cx = startX;
      let cy = startY;
      for (let seg = 0; seg < 8; seg++) {
        const ang = Math.sin(k * 1.45 + seg * 0.95) * 2.55;
        cx += Math.cos(ang) * 20;
        cy += Math.sin(ang) * 20;
        ctx.quadraticCurveTo(cx - 8, cy + 8, cx, cy);
      }
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(250, 252, 255, 0.56)' : 'rgba(12, 18, 34, 0.62)';
      ctx.lineWidth = 7 + (k % 5) * 2.2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    // Fine secondary cortical micro-grooves
    for (let m = 0; m < 180; m++) {
      const sx = (m * 113) % 512;
      const sy = (m * 197) % 512;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(
        sx + Math.cos(m) * 18,
        sy + Math.sin(m) * 18,
        sx + Math.cos(m * 1.7) * 32,
        sy + Math.sin(m * 1.3) * 32
      );
      ctx.strokeStyle = m % 2 === 0 ? 'rgba(241, 245, 249, 0.34)' : 'rgba(15, 23, 42, 0.38)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function createBrushedMetalTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#A0A0A0';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const shade = 135 + ((y * 37) % 45);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function createArmorPanelTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle micro-panel seam lines & chamfer bevel highlights
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
    ctx.lineWidth = 2;
    [64, 192, 320, 448].forEach((pos) => {
      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(180, pos);
      ctx.lineTo(212, pos + 20);
      ctx.lineTo(512, pos + 20);
      ctx.stroke();
    });
    [128, 384].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    });

    // Precision micro-fastener dots & vent louvers
    ctx.fillStyle = 'rgba(100, 116, 139, 0.48)';
    for (let y = 40; y < 500; y += 128) {
      for (let x = 24; x < 500; x += 128) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    for (let s = 0; s < 5; s++) {
      ctx.fillRect(280, 92 + s * 10, 64, 4);
      ctx.fillRect(54, 344 + s * 10, 52, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function createBarkTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5C3A21';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 4) {
      const dark = (x * 19) % 3 === 0;
      ctx.fillStyle = dark ? 'rgba(42, 24, 12, 0.55)' : 'rgba(122, 82, 48, 0.32)';
      ctx.fillRect(x, 0, 2 + (x % 3), 256);
    }
    for (let k = 0; k < 65; k++) {
      const kx = (k * 43) % 256;
      const ky = (k * 71) % 256;
      ctx.fillStyle = 'rgba(34, 18, 8, 0.5)';
      ctx.fillRect(kx, ky, 3, 14 + (k % 18));
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function createWoodRingsTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#D4A373';
    ctx.fillRect(0, 0, 256, 256);
    const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 126);
    grad.addColorStop(0, '#BC8A5F');
    grad.addColorStop(0.7, '#E0B78C');
    grad.addColorStop(1, '#A47148');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    for (let r = 10; r < 124; r += 8) {
      ctx.strokeStyle = r % 16 === 0 ? 'rgba(92, 58, 33, 0.45)' : 'rgba(140, 94, 53, 0.28)';
      ctx.lineWidth = r % 16 === 0 ? 2 : 1.2;
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.2) {
        const wobble = Math.sin(a * 4 + r * 0.2) * 2.2;
        const px = 128 + Math.cos(a) * (r + wobble);
        const py = 128 + Math.sin(a) * (r + wobble);
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    // Radial bark check cracks
    ctx.strokeStyle = 'rgba(72, 42, 20, 0.36)';
    ctx.lineWidth = 1.5;
    [0.4, 2.1, 4.3].forEach((ang) => {
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(ang) * 24, 128 + Math.sin(ang) * 24);
      ctx.lineTo(128 + Math.cos(ang) * 120, 128 + Math.sin(ang) * 120);
      ctx.stroke();
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function createWaterNormalTexture(renderer: THREE.WebGLRenderer): THREE.DataTexture {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const dx =
        Math.cos(u * 4 + v * 2) * 0.45 +
        Math.cos(u * 7 - v * 5) * 0.25 +
        Math.sin(u * 11 + v * 3) * 0.15;
      const dy =
        Math.sin(u * 3 + v * 5) * 0.45 +
        Math.sin(-u * 6 + v * 6) * 0.25 +
        Math.cos(u * 4 + v * 10) * 0.15;
      const idx = (y * size + x) * 4;
      data[idx] = Math.round(THREE.MathUtils.clamp(128 + dx * 52, 0, 255));
      data[idx + 1] = Math.round(THREE.MathUtils.clamp(128 + dy * 52, 0, 255));
      data[idx + 2] = 240;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

export function createTerrainGrainTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      const x = (i * 79) % 256;
      const y = (i * 193) % 256;
      const v = 225 + (i % 30);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 3, 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function createSkyDomeMaterial(): {
  material: THREE.ShaderMaterial;
  uniforms: {
    uZenithColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
  };
} {
  const uniforms = {
    uZenithColor: { value: new THREE.Color('#BAE6FD') },
    uHorizonColor: { value: new THREE.Color('#F8FAFC') },
    uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3).normalize() },
    uSunColor: { value: new THREE.Color('#FFFBEB') },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y * 1.15, 0.0, 1.0);
        vec3 sky = mix(uHorizonColor, uZenithColor, pow(h, 0.62));
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += uSunColor * pow(sunAmt, 24.0) * 0.45;
        sky += uSunColor * smoothstep(0.996, 0.9995, sunAmt) * 0.8;
        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  return { material, uniforms };
}

const TEXTURE_SLOTS = [
  'map',
  'normalMap',
  'bumpMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'aoMap',
  'alphaMap',
  'clearcoatMap',
  'clearcoatNormalMap',
] as const;

export function disposeObjectTree(root: THREE.Object3D): void {
  const seenGeos = new Set<THREE.BufferGeometry>();
  const seenMats = new Set<THREE.Material>();
  const seenTexs = new Set<THREE.Texture>();

  const disposeMat = (m: any) => {
    if (!m || typeof m.dispose !== 'function' || seenMats.has(m)) return;
    seenMats.add(m);
    for (const slot of TEXTURE_SLOTS) {
      const tex = m[slot];
      if (tex && typeof tex.dispose === 'function' && !seenTexs.has(tex)) {
        seenTexs.add(tex);
        tex.dispose();
      }
    }
    m.dispose();
  };

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !seenGeos.has(mesh.geometry)) {
      seenGeos.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    const mat = (mesh as any).material;
    if (Array.isArray(mat)) {
      mat.forEach(disposeMat);
    } else if (mat) {
      disposeMat(mat);
    }
  });
}
