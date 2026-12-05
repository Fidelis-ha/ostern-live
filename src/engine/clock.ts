/**
 * Central Engine Clock & Deterministic Seeded PRNG (Bibel §10, Prompt 11/13)
 *
 * All simulation subsystems (AnimationMixer, NPC gaze/blinks, water shaders,
 * particle physics, audio scheduling, handheld camera motion, demo timeline)
 * MUST read time exclusively from EngineClock and randomness exclusively from
 * SeededRng so live playback and offline fixed-step HQ export produce identical
 * deterministic frames.
 */

export type ClockMode = 'realtime' | 'fixed-step';

export interface ClockOptions {
  mode?: ClockMode;
  fixedStepSec?: number;
  maxDeltaSec?: number;
  /** Injectable monotonic millisecond source for deterministic unit testing. */
  nowProvider?: () => number;
}

export class EngineClock {
  private mode: ClockMode;
  private fixedStepSec: number;
  private maxDeltaSec: number;
  private nowProvider: () => number;

  private elapsedSec = 0;
  private deltaSec = 0;
  private unclampedDeltaSec = 0;
  private frameIndex = 0;
  private lastWallMs: number | null = null;
  private paused = false;

  constructor(options: ClockOptions = {}) {
    this.mode = options.mode ?? 'realtime';
    this.fixedStepSec = options.fixedStepSec ?? 1 / 30;
    this.maxDeltaSec = options.maxDeltaSec ?? 0.05;
    this.nowProvider =
      options.nowProvider ??
      (() => (typeof performance !== 'undefined' ? performance.now() : 0));
  }

  public getMode(): ClockMode {
    return this.mode;
  }

  public setMode(mode: ClockMode, fixedStepSec?: number): void {
    this.mode = mode;
    if (fixedStepSec !== undefined && fixedStepSec > 0) {
      this.fixedStepSec = fixedStepSec;
    }
    this.lastWallMs = null;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (!paused) {
      this.lastWallMs = null;
    }
  }

  public isPaused(): boolean {
    return this.paused;
  }

  /** Current simulation time in seconds. */
  public now(): number {
    return this.elapsedSec;
  }

  /** Current simulation time in milliseconds. */
  public nowMs(): number {
    return this.elapsedSec * 1000;
  }

  /** Clamped simulation delta of the most recent step in seconds. */
  public delta(): number {
    return this.deltaSec;
  }

  /**
   * Unclamped real-time delta (capped at 1.0 s for tab-switch safety) in `realtime` mode,
   * or exact `fixedStepSec` in `fixed-step` mode. Use for audio-synced live timelines
   * (e.g. DemoDirector) so low-FPS devices never fall into slow motion while offline
   * fixed-step capture remains 100% deterministic.
   */
  public unclampedDelta(): number {
    return this.unclampedDeltaSec;
  }

  /** Monotonic frame counter since creation / last reset. */
  public getFrameIndex(): number {
    return this.frameIndex;
  }

  /**
   * Advances the clock by one frame.
   * - In `realtime` mode: uses wall-clock delta clamped to `maxDeltaSec` for simulation,
   *   and preserves `unclampedDelta()` (capped at 1.0 s) for audio-synced live timelines.
   * - In `fixed-step` mode: advances by `overrideDtSec ?? fixedStepSec`.
   */
  public step(overrideDtSec?: number): number {
    if (this.paused && overrideDtSec === undefined) {
      this.deltaSec = 0;
      this.unclampedDeltaSec = 0;
      return 0;
    }

    let dt: number;
    let rawDt: number;
    if (this.mode === 'fixed-step') {
      rawDt = Math.max(0, overrideDtSec ?? this.fixedStepSec);
      dt = rawDt;
    } else if (overrideDtSec !== undefined) {
      rawDt = Math.min(1.0, Math.max(0, overrideDtSec));
      dt = Math.min(this.maxDeltaSec, rawDt);
    } else {
      const currentWallMs = this.nowProvider();
      if (this.lastWallMs === null) {
        rawDt = 0;
        dt = 0;
      } else {
        rawDt = Math.min(1.0, Math.max(0, (currentWallMs - this.lastWallMs) / 1000));
        dt = Math.min(this.maxDeltaSec, rawDt);
      }
      this.lastWallMs = currentWallMs;
    }

    this.deltaSec = dt;
    this.unclampedDeltaSec = rawDt;
    this.elapsedSec += dt;
    this.frameIndex += 1;
    return dt;
  }

  /**
   * Deterministic jump/advance to an absolute timestamp `targetSec`
   * (used by offline HQ export and headless demo capture).
   */
  public advanceTo(targetSec: number): number {
    const clampedTarget = Math.max(0, targetSec);
    const dt = Math.max(0, clampedTarget - this.elapsedSec);
    this.deltaSec = dt;
    this.unclampedDeltaSec = dt;
    this.elapsedSec = clampedTarget;
    this.frameIndex += 1;
    this.lastWallMs = null;
    return dt;
  }

  public reset(startSec = 0): void {
    this.elapsedSec = Math.max(0, startSec);
    this.deltaSec = 0;
    this.unclampedDeltaSec = 0;
    this.frameIndex = 0;
    this.lastWallMs = null;
  }
}

/**
 * Mulberry32 deterministic PRNG.
 * Zero dependency on Math.random() so simulations and offline HQ exports replay identically.
 */
export class SeededRng {
  private state: number;
  private readonly initialSeed: number;

  constructor(seed = 0x08142027) {
    this.initialSeed = seed >>> 0;
    this.state = this.initialSeed;
  }

  public getSeed(): number {
    return this.initialSeed;
  }

  public reset(seed?: number): void {
    this.state = (seed ?? this.initialSeed) >>> 0;
  }

  /** Returns deterministic float in [0, 1). */
  public next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Returns deterministic float in [min, max). */
  public range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /** Returns deterministic integer in [min, max] inclusive. */
  public int(min: number, max: number): number {
    const lo = Math.ceil(min);
    const hi = Math.floor(max);
    return lo + Math.floor(this.next() * (hi - lo + 1));
  }

  /** Deterministically picks an element from a non-empty array. */
  public pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error('SeededRng.pick() called with empty array');
    }
    return items[Math.floor(this.next() * items.length)];
  }

  /** Derives an independent child RNG stream from a string salt. */
  public fork(label: string): SeededRng {
    let hash = this.initialSeed ^ 0x811c9dc5;
    for (let i = 0; i < label.length; i++) {
      hash ^= label.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return new SeededRng(hash >>> 0);
  }
}
