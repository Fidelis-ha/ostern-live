import { describe, expect, it } from 'vitest';
import {
  QUALITY_PRESETS,
  RuntimeFpsRegulator,
  selectInitialQualityTier,
} from '../src/engine/quality';

describe('selectInitialQualityTier (Bibel §6)', () => {
  it('selects low for software WebGL, saveData, slow-2g/2g, or GPU tier <= 1', () => {
    expect(
      selectInitialQualityTier({ tier: 3, isMobile: false }, { effectiveType: '4g' }, true).tier,
    ).toBe('low');

    expect(
      selectInitialQualityTier({ tier: 3, isMobile: false }, { saveData: true }, false).tier,
    ).toBe('low');

    expect(
      selectInitialQualityTier({ tier: 3, isMobile: true }, { effectiveType: '2g' }, false).tier,
    ).toBe('low');

    expect(
      selectInitialQualityTier({ tier: 1, isMobile: true }, { effectiveType: '4g' }, false).tier,
    ).toBe('low');
  });

  it('selects medium for GPU tier 2, 3g network, or constrained mobile tier 3', () => {
    expect(
      selectInitialQualityTier({ tier: 2, isMobile: true }, { effectiveType: '4g' }, false).tier,
    ).toBe('medium');

    expect(
      selectInitialQualityTier({ tier: 3, isMobile: false }, { effectiveType: '3g' }, false).tier,
    ).toBe('medium');

    expect(
      selectInitialQualityTier(
        { tier: 3, isMobile: true, fps: 35 },
        { effectiveType: '4g' },
        false,
      ).tier,
    ).toBe('medium');
  });

  it('selects high for strong desktop or flagship mobile GPUs on 4g', () => {
    expect(
      selectInitialQualityTier(
        { tier: 3, isMobile: false, gpu: 'Apple M3' },
        { effectiveType: '4g', saveData: false },
        false,
      ).tier,
    ).toBe('high');

    expect(
      selectInitialQualityTier(
        { tier: 3, isMobile: true, fps: 60, gpu: 'Apple A17' },
        { effectiveType: '4g', saveData: false },
        false,
      ).tier,
    ).toBe('high');
  });
});

describe('RuntimeFpsRegulator (Bibel §6)', () => {
  it('lowers resolution (DPR) FIRST before degrading post/shadow quality', () => {
    const reg = new RuntimeFpsRegulator('high', 2.0);
    const initial = reg.getState();
    expect(initial.dpr).toBe(2.0);
    expect(initial.shadowMode).toBe('soft-2048');
    expect(initial.postMode).toBe('smaa-gtao');

    // Feed sustained low FPS (~20 FPS => dt = 0.05s) for ~3 seconds
    const reasons: string[] = [];
    for (let i = 0; i < 65; i++) {
      const res = reg.sampleFrame(0.05);
      if (res.changed && res.reason) {
        reasons.push(res.reason);
      }
    }

    expect(reasons.length).toBeGreaterThan(0);
    // First adjustment MUST be lower-dpr, shadows/post untouched
    expect(reasons[0]).toBe('lower-dpr');
    expect(reg.getState().dpr).toBeLessThan(2.0);
    expect(reg.getState().shadowMode).toBe('soft-2048');
    expect(reg.getState().postMode).toBe('smaa-gtao');

    // Continue low FPS until DPR hits minDpr floor, then effects/shadows lower
    for (let i = 0; i < 600; i++) {
      const res = reg.sampleFrame(0.05);
      if (res.changed && res.reason) {
        reasons.push(res.reason);
      }
    }

    expect(reg.getState().dpr).toBe(QUALITY_PRESETS.high.minDpr);
    expect(reasons).toContain('lower-effects');
    expect(reg.getState().postMode).not.toBe('smaa-gtao');
  });

  it('respects manual quality override and resumes automatic scaling when set back to null', () => {
    const reg = new RuntimeFpsRegulator('medium', 2.0);
    const forced = reg.setManualTier('low');
    expect(forced.tier).toBe('low');
    expect(forced.manualOverride).toBe(true);
    expect(forced.shadowMode).toBe('blob');

    // Sustained low FPS must not alter state under manual override
    for (let i = 0; i < 120; i++) {
      const res = reg.sampleFrame(0.08);
      expect(res.changed).toBe(false);
    }

    const backToAuto = reg.setManualTier(null);
    expect(backToAuto.manualOverride).toBe(false);
  });
});
