/**
 * Quality Tiers & Runtime FPS Regulator (Bibel §6)
 *
 * - Start detection via `detect-gpu` + `navigator.connection` (`effectiveType`, `saveData`)
 *   + software-WebGL detection.
 * - Runtime FPS regulator lowers dynamic resolution scale first, then shadows/post,
 *   unless the user selected a manual quality override.
 */

import { getGPUTier, type TierResult } from 'detect-gpu';
import type { QualityTier, RenderQualityTier } from './sceneManifest';

export type ShadowQualityMode = 'blob' | 'local-1024' | 'soft-2048' | 'ultra-4096';
export type PostQualityMode = 'none' | 'smaa' | 'smaa-gtao' | 'ultra';
export type LightmapResolution = '512' | '1k' | '2k';

export interface QualityPreset {
  tier: RenderQualityTier;
  label: string;
  minDpr: number;
  maxDpr: number;
  shadowMode: ShadowQualityMode;
  shadowMapSize: number;
  shadowFrustumRadius: number;
  postMode: PostQualityMode;
  lightmapRes: LightmapResolution;
  anisotropy: number;
  maxTrianglesBudget: number;
  maxDrawCallsBudget: number;
  targetFps: number;
}

export const QUALITY_PRESETS: Record<RenderQualityTier, QualityPreset> = {
  low: {
    tier: 'low',
    label: 'Niedrig (Stromsparend)',
    minDpr: 0.7,
    maxDpr: 1.0,
    shadowMode: 'blob',
    shadowMapSize: 0,
    shadowFrustumRadius: 0,
    postMode: 'none',
    lightmapRes: '512',
    anisotropy: 2,
    maxTrianglesBudget: 150_000,
    maxDrawCallsBudget: 100,
    targetFps: 30,
  },
  medium: {
    tier: 'medium',
    label: 'Mittel (Standard)',
    minDpr: 0.85,
    maxDpr: 1.5,
    shadowMode: 'local-1024',
    shadowMapSize: 1024,
    shadowFrustumRadius: 3.5,
    postMode: 'smaa',
    lightmapRes: '1k',
    anisotropy: 4,
    maxTrianglesBudget: 300_000,
    maxDrawCallsBudget: 150,
    targetFps: 30,
  },
  high: {
    tier: 'high',
    label: 'Hoch (Desktop / Flaggschiff)',
    minDpr: 1.0,
    maxDpr: 2.0,
    shadowMode: 'soft-2048',
    shadowMapSize: 2048,
    shadowFrustumRadius: 4.0,
    postMode: 'smaa-gtao',
    lightmapRes: '2k',
    anisotropy: 8,
    maxTrianglesBudget: 500_000,
    maxDrawCallsBudget: 200,
    targetFps: 60,
  },
  ultra: {
    tier: 'ultra',
    label: 'Ultra (Offline HQ-Export)',
    minDpr: 2.0,
    maxDpr: 2.0,
    shadowMode: 'ultra-4096',
    shadowMapSize: 4096,
    shadowFrustumRadius: 4.5,
    postMode: 'ultra',
    lightmapRes: '2k',
    anisotropy: 16,
    maxTrianglesBudget: 1_000_000,
    maxDrawCallsBudget: 300,
    targetFps: 30,
  },
};

export interface NetworkConnectionHints {
  effectiveType?: string;
  saveData?: boolean;
}

export interface GpuDetectionHints {
  tier: number;
  isMobile?: boolean;
  gpu?: string;
  fps?: number;
}

export interface InitialTierDecision {
  tier: QualityTier;
  reason: string;
  gpuName: string;
  saveData: boolean;
  effectiveType: string;
}

/**
 * Pure deterministic tier selection following Bibel §6:
 * - Software WebGL / GPU tier <= 1 / saveData / slow 2g/slow-2g -> `low`
 * - Mobile GPU tier 2 or 3g connection -> `medium`
 * - Desktop GPU tier >= 3 or high-end mobile tier >= 3 on 4g -> `high`
 */
export function selectInitialQualityTier(
  gpu: GpuDetectionHints,
  connection: NetworkConnectionHints | null | undefined,
  isSoftwareGl: boolean,
): InitialTierDecision {
  const saveData = Boolean(connection?.saveData);
  const effectiveType = connection?.effectiveType ?? '4g';
  const gpuName = gpu.gpu ?? (isSoftwareGl ? 'Software WebGL' : 'Unknown GPU');

  if (isSoftwareGl) {
    return { tier: 'low', reason: 'software-webgl', gpuName, saveData, effectiveType };
  }

  if (saveData || effectiveType === 'slow-2g' || effectiveType === '2g') {
    return { tier: 'low', reason: 'network-constrained', gpuName, saveData, effectiveType };
  }

  if (gpu.tier <= 1) {
    return { tier: 'low', reason: 'gpu-tier-low', gpuName, saveData, effectiveType };
  }

  if (effectiveType === '3g') {
    return { tier: 'medium', reason: 'network-3g', gpuName, saveData, effectiveType };
  }

  if (gpu.tier === 2) {
    return { tier: 'medium', reason: 'gpu-tier-medium', gpuName, saveData, effectiveType };
  }

  // GPU tier 3+: high on desktop or flagship mobile with strong estimated FPS
  if (gpu.isMobile && gpu.fps !== undefined && gpu.fps < 45) {
    return { tier: 'medium', reason: 'mobile-fps-headroom', gpuName, saveData, effectiveType };
  }

  return { tier: 'high', reason: 'gpu-tier-high', gpuName, saveData, effectiveType };
}

/** Browser-safe wrapper reading `detect-gpu` + `navigator.connection`. */
export async function detectDeviceQualityTier(
  isSoftwareGl: boolean,
): Promise<InitialTierDecision> {
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { connection?: NetworkConnectionHints }) : undefined;
  const conn: NetworkConnectionHints | undefined = nav?.connection;

  if (isSoftwareGl) {
    return selectInitialQualityTier({ tier: 0, gpu: 'Software WebGL' }, conn, true);
  }

  let gpuResult: TierResult | null = null;
  try {
    gpuResult = await getGPUTier({
      benchmarksURL: undefined,
      failIfMajorPerformanceCaveat: false,
    });
  } catch {
    gpuResult = null;
  }

  const isFallbackDesktop =
    gpuResult !== null &&
    gpuResult.type === 'FALLBACK' &&
    !gpuResult.isMobile;

  const hints: GpuDetectionHints = gpuResult
    ? {
        tier: isFallbackDesktop ? Math.max(gpuResult.tier, 2) : gpuResult.tier,
        isMobile: gpuResult.isMobile,
        gpu: gpuResult.gpu,
        fps: gpuResult.fps,
      }
    : {
        tier: 2,
        isMobile: typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent),
        gpu: 'Detected Fallback',
      };

  return selectInitialQualityTier(hints, conn, false);
}

export interface FpsRegulatorState {
  tier: QualityTier;
  /** Dynamic resolution multiplier applied to preset.maxDpr (clamped to [minDpr, maxDpr]). */
  dpr: number;
  shadowMode: ShadowQualityMode;
  postMode: PostQualityMode;
  smoothedFps: number;
  manualOverride: boolean;
}

export interface FpsAdjustmentResult {
  changed: boolean;
  reason?: 'lower-dpr' | 'lower-effects' | 'raise-dpr' | 'raise-effects';
  state: FpsRegulatorState;
}

/**
 * Runtime FPS regulator per Bibel §6:
 * Always scales resolution (DPR) down FIRST before touching shadows/post-processing.
 */
export class RuntimeFpsRegulator {
  private tier: QualityTier;
  private dpr: number;
  private shadowMode: ShadowQualityMode;
  private postMode: PostQualityMode;
  private manualOverride = false;
  private readonly deviceMaxDpr: number;

  private frameSamples: number[] = [];
  private readonly maxSamples = 30;
  private smoothedFps = 60;
  private lowFpsTimerSec = 0;
  private highFpsTimerSec = 0;

  constructor(initialTier: QualityTier, devicePixelRatio = 2) {
    this.tier = initialTier;
    this.deviceMaxDpr = Math.max(1, Math.min(2, devicePixelRatio));
    const preset = QUALITY_PRESETS[initialTier];
    this.dpr = Math.min(preset.maxDpr, this.deviceMaxDpr);
    this.shadowMode = preset.shadowMode;
    this.postMode = preset.postMode;
  }

  public getState(): FpsRegulatorState {
    return {
      tier: this.tier,
      dpr: this.dpr,
      shadowMode: this.shadowMode,
      postMode: this.postMode,
      smoothedFps: this.smoothedFps,
      manualOverride: this.manualOverride,
    };
  }

  public setManualTier(tier: QualityTier | null): FpsRegulatorState {
    if (tier === null) {
      this.manualOverride = false;
      this.lowFpsTimerSec = 0;
      this.highFpsTimerSec = 0;
      return this.getState();
    }
    this.manualOverride = true;
    this.tier = tier;
    const preset = QUALITY_PRESETS[tier];
    this.dpr = Math.min(preset.maxDpr, this.deviceMaxDpr);
    this.shadowMode = preset.shadowMode;
    this.postMode = preset.postMode;
    this.lowFpsTimerSec = 0;
    this.highFpsTimerSec = 0;
    return this.getState();
  }

  /**
   * Feeds a frame delta (in seconds) into the regulator.
   * Returns whether DPR or shadow/post settings changed.
   */
  public sampleFrame(dtSec: number): FpsAdjustmentResult {
    if (dtSec <= 0 || !Number.isFinite(dtSec)) {
      return { changed: false, state: this.getState() };
    }

    this.frameSamples.push(dtSec);
    if (this.frameSamples.length > this.maxSamples) {
      this.frameSamples.shift();
    }

    const avgDt =
      this.frameSamples.reduce((acc, v) => acc + v, 0) / this.frameSamples.length;
    this.smoothedFps = avgDt > 0 ? Math.min(144, 1 / avgDt) : 60;

    if (this.manualOverride || this.frameSamples.length < 10) {
      return { changed: false, state: this.getState() };
    }

    const preset = QUALITY_PRESETS[this.tier];
    const minFpsThreshold = this.tier === 'high' ? 38 : 26;
    const recoverFpsThreshold = this.tier === 'high' ? 54 : 48;

    if (this.smoothedFps < minFpsThreshold) {
      this.lowFpsTimerSec += dtSec;
      this.highFpsTimerSec = 0;

      if (this.lowFpsTimerSec >= 2.0) {
        this.lowFpsTimerSec = 0;
        // Step 1: Lower resolution (DPR) FIRST per Bibel §6
        if (this.dpr > preset.minDpr + 0.02) {
          this.dpr = Math.max(preset.minDpr, Number((this.dpr - 0.15).toFixed(2)));
          return { changed: true, reason: 'lower-dpr', state: this.getState() };
        }
        // Step 2: Only after DPR reaches floor, lower post / shadow quality
        if (this.postMode === 'smaa-gtao') {
          this.postMode = 'smaa';
          return { changed: true, reason: 'lower-effects', state: this.getState() };
        }
        if (this.postMode === 'smaa') {
          this.postMode = 'none';
          return { changed: true, reason: 'lower-effects', state: this.getState() };
        }
        if (this.shadowMode === 'soft-2048') {
          this.shadowMode = 'local-1024';
          return { changed: true, reason: 'lower-effects', state: this.getState() };
        }
        if (this.shadowMode === 'local-1024') {
          this.shadowMode = 'blob';
          return { changed: true, reason: 'lower-effects', state: this.getState() };
        }
      }
    } else if (this.smoothedFps > recoverFpsThreshold) {
      this.highFpsTimerSec += dtSec;
      this.lowFpsTimerSec = 0;

      if (this.highFpsTimerSec >= 4.0) {
        this.highFpsTimerSec = 0;
        const maxAllowedDpr = Math.min(preset.maxDpr, this.deviceMaxDpr);
        if (this.dpr < maxAllowedDpr - 0.02) {
          this.dpr = Math.min(maxAllowedDpr, Number((this.dpr + 0.1).toFixed(2)));
          return { changed: true, reason: 'raise-dpr', state: this.getState() };
        }
        if (this.shadowMode !== preset.shadowMode) {
          this.shadowMode = preset.shadowMode;
          return { changed: true, reason: 'raise-effects', state: this.getState() };
        }
        if (this.postMode !== preset.postMode) {
          this.postMode = preset.postMode;
          return { changed: true, reason: 'raise-effects', state: this.getState() };
        }
      }
    } else {
      this.lowFpsTimerSec = Math.max(0, this.lowFpsTimerSec - dtSec * 0.5);
      this.highFpsTimerSec = Math.max(0, this.highFpsTimerSec - dtSec * 0.5);
    }

    return { changed: false, state: this.getState() };
  }
}
