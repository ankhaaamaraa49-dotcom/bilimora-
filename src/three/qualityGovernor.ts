/**
 * Pure, framework-free Adaptive Quality Governor for Three.js viewports.
 *
 * Uses a sliding window of frame durations (ms) plus hysteresis cooldown so
 * slow laptops, integrated GPUs, or software WebGL step down DPR & shadows
 * smoothly without oscillating between tiers.
 */

export type QualityTier = 'high' | 'medium' | 'low';
export type QualityOverride = 'auto' | QualityTier;

export interface QualityProfile {
  tier: QualityTier;
  maxPixelRatio: number;
  shadowsEnabled: boolean;
  toneMappingExposure: number;
  particleBudgetScale: number;
}

export const QUALITY_PROFILES: Record<QualityTier, QualityProfile> = {
  high: {
    tier: 'high',
    maxPixelRatio: 2.0,
    shadowsEnabled: true,
    toneMappingExposure: 1.12,
    particleBudgetScale: 1.0,
  },
  medium: {
    tier: 'medium',
    maxPixelRatio: 1.25,
    shadowsEnabled: true,
    toneMappingExposure: 1.12,
    particleBudgetScale: 0.65,
  },
  low: {
    tier: 'low',
    maxPixelRatio: 0.85,
    shadowsEnabled: false,
    toneMappingExposure: 1.12,
    particleBudgetScale: 0.35,
  },
};

export interface GovernorStats {
  fps: number;
  avgFrameMs: number;
  p95FrameMs: number;
  sampleCount: number;
  tier: QualityTier;
  override: QualityOverride;
  tierChanges: number;
}

export interface AdaptiveQualityGovernorOptions {
  windowSize?: number;
  initialTier?: QualityTier;
  isSoftwareGl?: boolean;
  cooldownFrames?: number;
  downgradeFrameMs?: number; // e.g. > 28ms (~35fps)
  upgradeFrameMs?: number; // e.g. < 14ms (~71fps)
}

export class AdaptiveQualityGovernor {
  private readonly windowSize: number;
  private readonly samples: number[] = [];
  private readonly isSoftwareGl: boolean;
  private readonly cooldownFrames: number;
  private readonly downgradeFrameMs: number;
  private readonly upgradeFrameMs: number;

  private tier: QualityTier;
  private override: QualityOverride = 'auto';
  private framesSinceChange = 0;
  private tierChanges = 0;
  private emaFrameMs = 16.67;

  constructor(options: AdaptiveQualityGovernorOptions = {}) {
    this.windowSize = Math.max(12, Math.min(240, options.windowSize ?? 60));
    this.isSoftwareGl = Boolean(options.isSoftwareGl);
    this.cooldownFrames = Math.max(10, options.cooldownFrames ?? 45);
    this.downgradeFrameMs = options.downgradeFrameMs ?? 28;
    this.upgradeFrameMs = options.upgradeFrameMs ?? 14.5;
    this.tier = this.isSoftwareGl ? 'low' : (options.initialTier ?? 'high');
  }

  setOverride(next: QualityOverride): QualityProfile {
    this.override = next;
    if (next !== 'auto') {
      if (this.tier !== next) {
        this.tier = next;
        this.tierChanges += 1;
        this.framesSinceChange = 0;
      }
    } else if (this.isSoftwareGl) {
      this.tier = 'low';
    }
    return this.getProfile();
  }

  getOverride(): QualityOverride {
    return this.override;
  }

  getProfile(): QualityProfile {
    const activeTier = this.override === 'auto' ? this.tier : this.override;
    return QUALITY_PROFILES[activeTier];
  }

  recordFrame(durationMs: number): { changed: boolean; profile: QualityProfile } {
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
      return { changed: false, profile: this.getProfile() };
    }
    // Clamp extreme tab-background pauses so returning to the tab does not crash quality tier
    const clamped = Math.min(250, Math.max(1, durationMs));
    this.samples.push(clamped);
    if (this.samples.length > this.windowSize) {
      this.samples.shift();
    }
    this.emaFrameMs = this.emaFrameMs * 0.85 + clamped * 0.15;
    this.framesSinceChange += 1;

    if (this.override !== 'auto' || this.isSoftwareGl) {
      return { changed: false, profile: this.getProfile() };
    }

    if (this.samples.length < Math.min(24, this.windowSize) || this.framesSinceChange < this.cooldownFrames) {
      return { changed: false, profile: this.getProfile() };
    }

    const p95 = this.computeP95();
    let nextTier: QualityTier = this.tier;

    if (p95 > this.downgradeFrameMs) {
      if (this.tier === 'high') nextTier = 'medium';
      else if (this.tier === 'medium') nextTier = 'low';
    } else if (p95 < this.upgradeFrameMs && this.emaFrameMs < this.upgradeFrameMs) {
      if (this.tier === 'low') nextTier = 'medium';
      else if (this.tier === 'medium') nextTier = 'high';
    }

    if (nextTier !== this.tier) {
      this.tier = nextTier;
      this.tierChanges += 1;
      this.framesSinceChange = 0;
      return { changed: true, profile: this.getProfile() };
    }

    return { changed: false, profile: this.getProfile() };
  }

  private computeP95(): number {
    if (this.samples.length === 0) return 16.67;
    const sorted = [...this.samples].sort((a, b) => a - b);
    const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
    return sorted[idx];
  }

  getStats(): GovernorStats {
    const avg =
      this.samples.length > 0
        ? this.samples.reduce((sum, v) => sum + v, 0) / this.samples.length
        : this.emaFrameMs;
    const fps = avg > 0 ? Math.min(240, Math.round(1000 / avg)) : 0;
    return {
      fps,
      avgFrameMs: Math.round(avg * 10) / 10,
      p95FrameMs: Math.round(this.computeP95() * 10) / 10,
      sampleCount: this.samples.length,
      tier: this.override === 'auto' ? this.tier : this.override,
      override: this.override,
      tierChanges: this.tierChanges,
    };
  }
}
