/**
 * Unified Three.js RenderKernel for Bilimora.
 *
 * Centralizes:
 * - Adaptive Quality Governor (rolling p95 frame time -> dynamic DPR & shadow scaling)
 * - Software WebGL guard & GPU renderer introspection
 * - WebGPU capability probe (honest telemetry without breaking WebGL2 compatibility)
 * - WebGL context loss / restoration handling
 * - Zero-overhead pub/sub telemetry bus consumed by RenderTelemetryHud
 */

import type * as THREE from 'three';
import {
  AdaptiveQualityGovernor,
  type QualityOverride,
  type QualityProfile,
  type QualityTier,
} from './qualityGovernor.ts';

export interface RenderTelemetrySnapshot {
  fps: number;
  avgFrameMs: number;
  p95FrameMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  pixelRatio: number;
  shadowsEnabled: boolean;
  tier: QualityTier;
  override: QualityOverride;
  tierChanges: number;
  isSoftwareGl: boolean;
  webgpuSupported: boolean;
  gpuName: string;
  contextLost: boolean;
  activeViewports: number;
  backend: 'webgl2' | 'webgl1' | 'unavailable';
}

const QUALITY_STORAGE_KEY = 'bilimora_render_quality_override_v1';

let sharedOverride: QualityOverride = readSavedOverride();
let cachedWebGpuSupported: boolean | null = null;
let cachedGpuName = 'Unknown GPU';
const telemetryListeners = new Set<(snap: RenderTelemetrySnapshot) => void>();
const activeKernels = new Set<RenderKernel>();

let latestSnapshot: RenderTelemetrySnapshot = {
  fps: 0,
  avgFrameMs: 0,
  p95FrameMs: 0,
  drawCalls: 0,
  triangles: 0,
  geometries: 0,
  textures: 0,
  pixelRatio: 1,
  shadowsEnabled: true,
  tier: 'high',
  override: sharedOverride,
  tierChanges: 0,
  isSoftwareGl: false,
  webgpuSupported: false,
  gpuName: cachedGpuName,
  contextLost: false,
  activeViewports: 0,
  backend: 'webgl2',
};

function readSavedOverride(): QualityOverride {
  try {
    const raw = localStorage.getItem(QUALITY_STORAGE_KEY);
    if (raw === 'auto' || raw === 'high' || raw === 'medium' || raw === 'low') {
      return raw;
    }
  } catch {
    // private mode or SSR
  }
  return 'auto';
}

function saveOverride(override: QualityOverride): void {
  try {
    localStorage.setItem(QUALITY_STORAGE_KEY, override);
  } catch {
    // ignore storage quota errors
  }
}

function probeWebGpu(): boolean {
  if (cachedWebGpuSupported !== null) return cachedWebGpuSupported;
  if (typeof navigator === 'undefined') {
    cachedWebGpuSupported = false;
    return false;
  }
  const nav = navigator as Navigator & { gpu?: { requestAdapter?: () => Promise<unknown> } };
  cachedWebGpuSupported = typeof nav.gpu?.requestAdapter === 'function';
  return cachedWebGpuSupported;
}

function detectGpuMetadata(renderer: THREE.WebGLRenderer): {
  gpuName: string;
  backend: 'webgl2' | 'webgl1';
} {
  const gl = renderer.getContext();
  const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  let gpuName = 'WebGL GPU';
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const raw = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (raw.trim()) gpuName = raw.trim().slice(0, 64);
    }
  } catch {
    // keep default
  }
  return { gpuName, backend: isWebGL2 ? 'webgl2' : 'webgl1' };
}

function emitTelemetry(): void {
  for (const listener of telemetryListeners) {
    try {
      listener(latestSnapshot);
    } catch {
      // protect render loop from subscriber errors
    }
  }
}

export function getRenderTelemetry(): RenderTelemetrySnapshot {
  return latestSnapshot;
}

export function subscribeRenderTelemetry(listener: (snap: RenderTelemetrySnapshot) => void): () => void {
  telemetryListeners.add(listener);
  listener(latestSnapshot);
  return () => {
    telemetryListeners.delete(listener);
  };
}

export function setGlobalQualityOverride(override: QualityOverride): void {
  sharedOverride = override;
  saveOverride(override);
  for (const kernel of activeKernels) {
    kernel.applyOverride(override);
  }
  latestSnapshot = {
    ...latestSnapshot,
    override,
    tier: override === 'auto' ? latestSnapshot.tier : override,
  };
  emitTelemetry();
}

export class RenderKernel {
  readonly renderer: THREE.WebGLRenderer;
  readonly isSoftwareGl: boolean;
  readonly governor: AdaptiveQualityGovernor;
  readonly gpuName: string;
  readonly backend: 'webgl2' | 'webgl1';
  readonly webgpuSupported: boolean;

  private contextLost = false;
  private lastEmitMs = 0;
  private lastFrameStartMs = 0;
  private readonly onContextLostHandler: (e: Event) => void;
  private readonly onContextRestoredHandler: () => void;

  constructor(renderer: THREE.WebGLRenderer, isSoftwareGl: boolean) {
    this.renderer = renderer;
    this.isSoftwareGl = isSoftwareGl;
    this.webgpuSupported = probeWebGpu();
    const meta = detectGpuMetadata(renderer);
    this.gpuName = meta.gpuName;
    this.backend = meta.backend;
    cachedGpuName = meta.gpuName;

    this.governor = new AdaptiveQualityGovernor({ isSoftwareGl });
    if (sharedOverride !== 'auto') {
      this.governor.setOverride(sharedOverride);
    }
    this.applyProfile(this.governor.getProfile());

    this.onContextLostHandler = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
      this.publishTelemetry(true);
    };
    this.onContextRestoredHandler = () => {
      this.contextLost = false;
      this.applyProfile(this.governor.getProfile());
      this.publishTelemetry(true);
    };

    renderer.domElement.addEventListener('webglcontextlost', this.onContextLostHandler, false);
    renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredHandler, false);

    activeKernels.add(this);
    this.publishTelemetry(true);
  }

  applyOverride(override: QualityOverride): void {
    const profile = this.governor.setOverride(override);
    this.applyProfile(profile);
    this.publishTelemetry(true);
  }

  private applyProfile(profile: QualityProfile): void {
    if (this.contextLost) return;
    const deviceDpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
    const targetDpr = this.isSoftwareGl
      ? 1
      : Math.max(0.75, Math.min(deviceDpr, profile.maxPixelRatio));
    this.renderer.setPixelRatio(targetDpr);
    const shouldShadow = !this.isSoftwareGl && profile.shadowsEnabled;
    if (this.renderer.shadowMap.enabled !== shouldShadow) {
      this.renderer.shadowMap.enabled = shouldShadow;
      this.renderer.shadowMap.needsUpdate = true;
    }
  }

  /**
   * Called right around renderer.render(scene, camera) to measure actual GPU/JS frame pacing.
   */
  recordFrame(durationMs?: number): void {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const measured =
      typeof durationMs === 'number'
        ? durationMs
        : this.lastFrameStartMs > 0
        ? now - this.lastFrameStartMs
        : 16.67;
    this.lastFrameStartMs = now;

    const { changed, profile } = this.governor.recordFrame(measured);
    if (changed) {
      this.applyProfile(profile);
      this.publishTelemetry(true);
      return;
    }
    this.publishTelemetry(false);
  }

  private publishTelemetry(force: boolean): void {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!force && now - this.lastEmitMs < 480) return;
    this.lastEmitMs = now;

    const stats = this.governor.getStats();
    const info = this.renderer.info;
    latestSnapshot = {
      fps: stats.fps,
      avgFrameMs: stats.avgFrameMs,
      p95FrameMs: stats.p95FrameMs,
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      pixelRatio: Math.round(this.renderer.getPixelRatio() * 100) / 100,
      shadowsEnabled: this.renderer.shadowMap.enabled,
      tier: stats.tier,
      override: stats.override,
      tierChanges: stats.tierChanges,
      isSoftwareGl: this.isSoftwareGl,
      webgpuSupported: this.webgpuSupported,
      gpuName: this.gpuName,
      contextLost: this.contextLost,
      activeViewports: activeKernels.size,
      backend: this.backend,
    };
    emitTelemetry();
  }

  dispose(): void {
    activeKernels.delete(this);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostHandler);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredHandler);
    latestSnapshot = {
      ...latestSnapshot,
      activeViewports: activeKernels.size,
    };
    emitTelemetry();
  }
}

export function getActiveRenderKernelCount(): number {
  return activeKernels.size;
}
