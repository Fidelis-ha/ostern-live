import { describe, expect, it } from 'vitest';
import { SeededRng } from '../src/engine/clock';
import {
  DEFAULT_COARTICULATION_SEC,
  RHUBARB_VISEMES,
  VISEME_JAW_OPEN,
  createBlinkState,
  dampVisemeWeights,
  evaluateBlinkWeight,
  mapEmotionToFacialExpression,
  parseLipsyncJson,
  resolveLipsyncUrlFromAudioFile,
  sampleLipsyncVisemes,
  synthesizeFallbackVisemes,
  type LipsyncData,
} from '../src/game/lipsync';

const SAMPLE_LIPSYNC_DATA: LipsyncData = {
  metadata: {
    soundFile: 'messenger_react_01.wav',
    duration: 1.2,
  },
  mouthCues: [
    { start: 0.0, end: 0.2, value: 'X' },
    { start: 0.2, end: 0.5, value: 'D' },
    { start: 0.5, end: 0.8, value: 'B' },
    { start: 0.8, end: 1.0, value: 'F' },
    { start: 1.0, end: 1.2, value: 'X' },
  ],
};

describe('Lipsync Viseme Mapping, Coarticulation (~60 ms), Blink & Emotion', () => {
  it('resolves <id>.lipsync.json URLs from audio filenames', () => {
    expect(resolveLipsyncUrlFromAudioFile('/scenes/hof-am-brunnen/audio/messenger_react_01.mp3')).toBe(
      '/scenes/hof-am-brunnen/audio/messenger_react_01.lipsync.json',
    );
    expect(resolveLipsyncUrlFromAudioFile('/audio/line_02.ogg')).toBe('/audio/line_02.lipsync.json');
  });

  it('parses and sorts valid Rhubarb mouthCues while filtering invalid entries', () => {
    const parsed = parseLipsyncJson({
      metadata: { soundFile: 'test.wav', duration: 0.8 },
      mouthCues: [
        { start: 0.4, end: 0.8, value: 'c' },
        { start: 0.0, end: 0.4, value: 'A' },
        { start: 0.2, end: 0.3, value: 'INVALID' },
        { start: 0.5, end: 0.2, value: 'D' }, // end < start -> invalid
      ],
    });

    expect(parsed).not.toBeNull();
    expect(parsed!.mouthCues).toEqual([
      { start: 0.0, end: 0.4, value: 'A' },
      { start: 0.4, end: 0.8, value: 'C' },
    ]);
  });

  it('maps every Rhubarb viseme (A..H, X) to Bibel §5 viseme_<X> shapekeys and jawOpen', () => {
    for (const v of RHUBARB_VISEMES) {
      const singleCue: LipsyncData = {
        mouthCues: [{ start: 0.0, end: 0.5, value: v }],
      };
      const weights = sampleLipsyncVisemes(singleCue, 0.25, DEFAULT_COARTICULATION_SEC);
      const activeKey = `viseme_${v}` as const;

      expect(weights[activeKey]).toBeCloseTo(1.0, 4);
      expect(weights.jawOpen).toBeCloseTo(VISEME_JAW_OPEN[v], 4);

      for (const other of RHUBARB_VISEMES) {
        if (other !== v) {
          expect(weights[`viseme_${other}`]).toBeCloseTo(0.0, 4);
        }
      }
    }
  });

  it('applies smooth ~60 ms coarticulation crossfade across cue boundaries', () => {
    // Center of cue D (0.35s): pure D
    const midD = sampleLipsyncVisemes(SAMPLE_LIPSYNC_DATA, 0.35, 0.06);
    expect(midD.viseme_D).toBeCloseTo(1.0, 4);
    expect(midD.viseme_B).toBeCloseTo(0.0, 4);

    // Exact boundary between D (0.2..0.5) and B (0.5..0.8) at t = 0.50s -> 50/50 blend
    const atBoundary = sampleLipsyncVisemes(SAMPLE_LIPSYNC_DATA, 0.5, 0.06);
    expect(atBoundary.viseme_D).toBeCloseTo(0.5, 3);
    expect(atBoundary.viseme_B).toBeCloseTo(0.5, 3);
    expect(atBoundary.viseme_D + atBoundary.viseme_B).toBeCloseTo(1.0, 4);

    // 15 ms before boundary (inside 60 ms window = ±30 ms): mostly D, B ramping in smoothly
    const preBoundary = sampleLipsyncVisemes(SAMPLE_LIPSYNC_DATA, 0.485, 0.06);
    expect(preBoundary.viseme_D).toBeGreaterThan(0.5);
    expect(preBoundary.viseme_D).toBeLessThan(1.0);
    expect(preBoundary.viseme_B).toBeGreaterThan(0.0);
    expect(preBoundary.viseme_B).toBeLessThan(0.5);
    expect(preBoundary.viseme_D + preBoundary.viseme_B).toBeCloseTo(1.0, 4);

    // 15 ms after boundary: mostly B, D fading out smoothly
    const postBoundary = sampleLipsyncVisemes(SAMPLE_LIPSYNC_DATA, 0.515, 0.06);
    expect(postBoundary.viseme_B).toBeGreaterThan(0.5);
    expect(postBoundary.viseme_D).toBeGreaterThan(0.0);
    expect(postBoundary.viseme_B + postBoundary.viseme_D).toBeCloseTo(1.0, 4);

    // Returns to idle viseme_X after clip ends
    const afterEnd = sampleLipsyncVisemes(SAMPLE_LIPSYNC_DATA, 1.4, 0.06);
    expect(afterEnd.viseme_X).toBe(1);
    expect(afterEnd.jawOpen).toBe(0);
  });

  it('produces smooth exponential damping and procedural fallback visemes', () => {
    const current = sampleLipsyncVisemes(null, 0);
    const target = sampleLipsyncVisemes(SAMPLE_LIPSYNC_DATA, 0.35);

    dampVisemeWeights(current, target, 0.03, 0.06);
    expect(current.viseme_D).toBeGreaterThan(0.5);
    expect(current.viseme_D).toBeLessThan(0.95);

    const silentFallback = synthesizeFallbackVisemes(0.01, 1.0);
    expect(silentFallback.viseme_X).toBe(1);
    expect(silentFallback.jawOpen).toBe(0);

    const loudFallback = synthesizeFallbackVisemes(0.85, 0.5);
    expect(loudFallback.jawOpen).toBeGreaterThan(0.4);
  });

  it('generates deterministic, natural blinks driven exclusively by SeededRng', () => {
    const rngA = new SeededRng(0x20260405).fork('NPC_Messenger_blink');
    const rngB = new SeededRng(0x20260405).fork('NPC_Messenger_blink');
    const stateA = createBlinkState(rngA, 0);
    const stateB = createBlinkState(rngB, 0);

    let peakWeight = 0;
    let blinkFrames = 0;

    for (let step = 0; step < 400; step++) {
      const t = step * 0.05; // 20 seconds total
      const wA = evaluateBlinkWeight(stateA, t, rngA);
      const wB = evaluateBlinkWeight(stateB, t, rngB);

      expect(wA).toBe(wB); // 100% deterministic
      expect(wA).toBeGreaterThanOrEqual(0);
      expect(wA).toBeLessThanOrEqual(1);

      if (wA > 0.05) blinkFrames++;
      if (wA > peakWeight) peakWeight = wA;
    }

    expect(blinkFrames).toBeGreaterThan(5);
    expect(peakWeight).toBeGreaterThan(0.6);
  });

  it('maps Ink # emotion tags to eyebrow and mouth shapekey weights', () => {
    const urgent = mapEmotionToFacialExpression('atemlos_flehend');
    expect(urgent.browInnerUp).toBeGreaterThan(0.6);
    expect(urgent.browDown).toBe(0);

    const grumpy = mapEmotionToFacialExpression('brummig_skeptisch');
    expect(grumpy.browDown).toBeGreaterThan(0.5);
    expect(grumpy.mouthFrown).toBeGreaterThan(0.1);

    const laughing = mapEmotionToFacialExpression('lachend_stolz');
    expect(laughing.mouthSmile).toBeGreaterThan(0.6);

    const calmDeep = mapEmotionToFacialExpression('ruhig_tief');
    expect(calmDeep.browInnerUp).toBeGreaterThan(0.2);

    const neutral = mapEmotionToFacialExpression(null);
    expect(neutral).toEqual({
      browInnerUp: 0,
      browDown: 0,
      mouthSmile: 0,
      mouthFrown: 0,
    });
  });
});
