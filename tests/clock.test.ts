import { describe, expect, it } from 'vitest';
import { EngineClock, SeededRng } from '../src/engine/clock';

describe('EngineClock', () => {
  it('advances deterministically in realtime mode using injectable nowProvider and clamps maxDeltaSec', () => {
    let wallMs = 1000;
    const clock = new EngineClock({
      mode: 'realtime',
      maxDeltaSec: 0.05,
      nowProvider: () => wallMs,
    });

    // First step initializes reference wall time (dt = 0)
    expect(clock.step()).toBe(0);
    expect(clock.now()).toBe(0);
    expect(clock.getFrameIndex()).toBe(1);

    // 16ms frame
    wallMs += 16;
    const dt1 = clock.step();
    expect(dt1).toBeCloseTo(0.016, 6);
    expect(clock.now()).toBeCloseTo(0.016, 6);
    expect(clock.nowMs()).toBeCloseTo(16, 4);

    // 500ms tab stall gets clamped to 0.05s
    wallMs += 500;
    const dt2 = clock.step();
    expect(dt2).toBeCloseTo(0.05, 6);
    expect(clock.now()).toBeCloseTo(0.066, 6);
    expect(clock.delta()).toBeCloseTo(0.05, 6);
  });

  it('supports fixed-step offline mode and absolute advanceTo for HQ export', () => {
    const clock = new EngineClock({ mode: 'fixed-step', fixedStepSec: 1 / 30 });
    expect(clock.getMode()).toBe('fixed-step');

    for (let i = 0; i < 30; i++) {
      clock.step();
    }
    expect(clock.now()).toBeCloseTo(1.0, 6);
    expect(clock.getFrameIndex()).toBe(30);

    // Absolute jump to 12.5s
    const jumpDt = clock.advanceTo(12.5);
    expect(jumpDt).toBeCloseTo(11.5, 6);
    expect(clock.now()).toBeCloseTo(12.5, 6);

    // Pause prevents advancing without override
    clock.setPaused(true);
    expect(clock.isPaused()).toBe(true);
    expect(clock.step()).toBe(0);
    expect(clock.now()).toBeCloseTo(12.5, 6);

    // Reset restores clean timeline
    clock.setPaused(false);
    clock.reset(2.0);
    expect(clock.now()).toBe(2.0);
    expect(clock.delta()).toBe(0);
    expect(clock.getFrameIndex()).toBe(0);
  });

  it('switches cleanly between realtime and fixed-step modes and tracks unclampedDelta', () => {
    let wallMs = 5000;
    const clock = new EngineClock({
      mode: 'realtime',
      maxDeltaSec: 0.05,
      nowProvider: () => wallMs,
    });
    clock.step(); // initialize wall reference

    // Low-FPS 250ms frame: simulation delta is clamped to 0.05s, while unclampedDelta keeps true 0.25s wall time
    wallMs += 250;
    expect(clock.step()).toBeCloseTo(0.05, 6);
    expect(clock.unclampedDelta()).toBeCloseTo(0.25, 6);

    // Tab stall (3000ms) caps unclampedDelta at 1.0s for safety
    wallMs += 3000;
    clock.step();
    expect(clock.delta()).toBeCloseTo(0.05, 6);
    expect(clock.unclampedDelta()).toBeCloseTo(1.0, 6);

    // Fixed-step mode: unclampedDelta equals exact fixedStepSec
    clock.setMode('fixed-step', 1 / 60);
    expect(clock.getMode()).toBe('fixed-step');
    expect(clock.step()).toBeCloseTo(1 / 60, 6);
    expect(clock.unclampedDelta()).toBeCloseTo(1 / 60, 6);
  });
});

describe('SeededRng', () => {
  it('produces identical sequences for identical seeds and resets reproducibly', () => {
    const a = new SeededRng(0x08142027);
    const b = new SeededRng(0x08142027);

    const seqA = Array.from({ length: 12 }, () => a.next());
    const seqB = Array.from({ length: 12 }, () => b.next());
    expect(seqA).toEqual(seqB);

    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }

    a.reset();
    expect(a.next()).toBe(seqA[0]);
  });

  it('supports deterministic range, int, pick, and independent fork streams', () => {
    const root = new SeededRng(42);
    const particles = root.fork('particles');
    const npcBlinks = root.fork('npc-blinks');

    expect(particles.getSeed()).not.toBe(npcBlinks.getSeed());
    expect(particles.next()).not.toBe(npcBlinks.next());

    for (let i = 0; i < 30; i++) {
      const r = particles.range(-2.5, 5.5);
      expect(r).toBeGreaterThanOrEqual(-2.5);
      expect(r).toBeLessThan(5.5);

      const n = npcBlinks.int(1, 6);
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(6);
    }

    const items = ['a', 'b', 'c'] as const;
    const picked = root.pick(items);
    expect(items).toContain(picked);
    expect(() => root.pick([])).toThrow();
  });
});
