/**
 * Rhubarb Lip-Sync, Coarticulation (~60 ms), Seeded Blink & Emotion Brow Mapping (Bibel §5, §8)
 *
 * Pure, deterministic facial animation math:
 * - Parses `<id>.lipsync.json` (Rhubarb Lip Sync `-r phonetic` output with mouthCues A..H, X).
 * - Maps Rhubarb mouth shapes to Bibel §5 shapekeys (`viseme_A..viseme_H`, `viseme_X`, `jawOpen`)
 *   with smooth ~60 ms coarticulation crossfading around cue transitions.
 * - Provides deterministic blinking via `SeededRng` (`eyeBlink_L`, `eyeBlink_R`, legacy `Blink`).
 * - Maps Ink `# emotion:<Stimmung>` tags to eyebrow/mouth shapekeys
 *   (`browInnerUp`, `browDown`, `mouthSmile`, `mouthFrown`).
 */

import type { SeededRng } from '../engine/clock';

export const RHUBARB_VISEMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'X'] as const;
export type RhubarbViseme = (typeof RHUBARB_VISEMES)[number];

export type VisemeShapekeyName = `viseme_${RhubarbViseme}`;

export interface MouthCue {
  start: number;
  end: number;
  value: RhubarbViseme;
}

export interface LipsyncData {
  metadata?: {
    soundFile?: string;
    duration?: number;
  };
  mouthCues: MouthCue[];
}

export interface VisemeWeights {
  viseme_A: number;
  viseme_B: number;
  viseme_C: number;
  viseme_D: number;
  viseme_E: number;
  viseme_F: number;
  viseme_G: number;
  viseme_H: number;
  viseme_X: number;
  jawOpen: number;
}

export interface FacialExpressionWeights {
  browInnerUp: number;
  browDown: number;
  mouthSmile: number;
  mouthFrown: number;
}

export interface BlinkState {
  nextBlinkAt: number;
  blinkStartAt: number;
  blinkEndAt: number;
  blinkDuration: number;
  pendingDoubleBlink: boolean;
}

/** Default coarticulation crossfade duration (~60 ms per specification). */
export const DEFAULT_COARTICULATION_SEC = 0.06;

/** Jaw-opening contribution for each Rhubarb viseme (supports jawOpen & legacy MouthOpen). */
export const VISEME_JAW_OPEN: Record<RhubarbViseme, number> = {
  A: 0.04, // Closed lips (P, B, M)
  B: 0.22, // Slightly open, clenched teeth (K, S, T)
  C: 0.56, // Open mouth (E, AE)
  D: 0.86, // Wide open mouth (AA, AI)
  E: 0.48, // Rounded open (AO, ER)
  F: 0.24, // Puckered lips (UW, OW, W)
  G: 0.2,  // Upper teeth on lower lip (F, V)
  H: 0.36, // Tongue lifted (L)
  X: 0.0,  // Idle / silence
};

const VALID_VISEME_SET = new Set<string>(RHUBARB_VISEMES);

export function createZeroVisemeWeights(): VisemeWeights {
  return {
    viseme_A: 0,
    viseme_B: 0,
    viseme_C: 0,
    viseme_D: 0,
    viseme_E: 0,
    viseme_F: 0,
    viseme_G: 0,
    viseme_H: 0,
    viseme_X: 1,
    jawOpen: 0,
  };
}

export function createNeutralExpression(): FacialExpressionWeights {
  return {
    browInnerUp: 0,
    browDown: 0,
    mouthSmile: 0,
    mouthFrown: 0,
  };
}

function smoothstep01(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

/**
 * Validates and normalizes raw parsed JSON from `<id>.lipsync.json` into sorted `LipsyncData`.
 */
export function parseLipsyncJson(raw: unknown): LipsyncData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.mouthCues)) return null;

  const mouthCues: MouthCue[] = [];
  for (const item of obj.mouthCues) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const start = typeof rec.start === 'number' && Number.isFinite(rec.start) ? rec.start : -1;
    const end = typeof rec.end === 'number' && Number.isFinite(rec.end) ? rec.end : -1;
    const val = typeof rec.value === 'string' ? rec.value.trim().toUpperCase() : '';
    if (start >= 0 && end >= start && VALID_VISEME_SET.has(val)) {
      mouthCues.push({ start, end, value: val as RhubarbViseme });
    }
  }

  mouthCues.sort((a, b) => a.start - b.start);

  const metaObj =
    obj.metadata && typeof obj.metadata === 'object'
      ? (obj.metadata as Record<string, unknown>)
      : undefined;

  return {
    metadata: metaObj
      ? {
          soundFile: typeof metaObj.soundFile === 'string' ? metaObj.soundFile : undefined,
          duration: typeof metaObj.duration === 'number' ? metaObj.duration : undefined,
        }
      : undefined,
    mouthCues,
  };
}

/**
 * Resolves `<id>.lipsync.json` URL from an audio file URL (e.g., `foo.mp3` -> `foo.lipsync.json`).
 */
export function resolveLipsyncUrlFromAudioFile(audioFileUrl: string): string {
  return audioFileUrl.replace(/\.(mp3|wav|ogg|m4a|webm)$/i, '.lipsync.json');
}

/**
 * Samples Bibel §5 viseme shapekey weights at `timeSec` with smooth ~60 ms coarticulation.
 *
 * Around every boundary `T` between cue `i` and cue `i+1`, the blend window `[T - half, T + half]`
 * (width `coarticulationSec`, capped to half of adjacent cue durations so very short phonemes
 * still reach clear articulation) smoothly crossfades using a cubic smoothstep curve.
 */
export function sampleLipsyncVisemes(
  data: LipsyncData | null | undefined,
  timeSec: number,
  coarticulationSec = DEFAULT_COARTICULATION_SEC,
): VisemeWeights {
  const weights: VisemeWeights = {
    viseme_A: 0,
    viseme_B: 0,
    viseme_C: 0,
    viseme_D: 0,
    viseme_E: 0,
    viseme_F: 0,
    viseme_G: 0,
    viseme_H: 0,
    viseme_X: 0,
    jawOpen: 0,
  };

  if (!data || data.mouthCues.length === 0 || !Number.isFinite(timeSec) || timeSec < 0) {
    weights.viseme_X = 1;
    return weights;
  }

  const cues = data.mouthCues;
  const lastCue = cues[cues.length - 1];
  if (timeSec >= lastCue.end + coarticulationSec * 0.5) {
    weights.viseme_X = 1;
    return weights;
  }

  // Locate cue index containing or immediately preceding timeSec
  let idx = -1;
  for (let i = 0; i < cues.length; i++) {
    if (timeSec >= cues[i].start && timeSec < cues[i].end) {
      idx = i;
      break;
    }
    if (timeSec < cues[i].start) {
      idx = i - 1;
      break;
    }
  }
  if (idx === -1 && timeSec >= lastCue.end) {
    idx = cues.length - 1;
  }

  const currentCue = idx >= 0 ? cues[idx] : null;
  const prevCue = idx > 0 ? cues[idx - 1] : null;
  const nextCue = idx + 1 < cues.length ? cues[idx + 1] : null;

  const currentViseme: RhubarbViseme =
    currentCue && timeSec <= currentCue.end ? currentCue.value : 'X';
  const curDur = currentCue ? Math.max(0.01, currentCue.end - currentCue.start) : 0.1;

  const halfBlend = Math.max(0.001, coarticulationSec * 0.5);

  // Check transition from previous cue into current cue
  if (currentCue) {
    const prevViseme: RhubarbViseme = prevCue ? prevCue.value : 'X';
    const prevDur = prevCue ? Math.max(0.01, prevCue.end - prevCue.start) : curDur;
    const inHalf = Math.min(halfBlend, curDur * 0.45, prevDur * 0.45);
    const distFromStart = timeSec - currentCue.start;

    if (distFromStart >= -inHalf && distFromStart < inHalf && prevViseme !== currentViseme) {
      const alpha = smoothstep01((distFromStart + inHalf) / (2 * inHalf));
      addVisemeContribution(weights, prevViseme, 1 - alpha);
      addVisemeContribution(weights, currentViseme, alpha);
      return weights;
    }

    // Check transition from current cue into next cue (or silence X at end)
    const nextViseme: RhubarbViseme = nextCue ? nextCue.value : 'X';
    const nextDur = nextCue ? Math.max(0.01, nextCue.end - nextCue.start) : curDur;
    const outHalf = Math.min(halfBlend, curDur * 0.45, nextDur * 0.45);
    const distToEnd = currentCue.end - timeSec;

    if (distToEnd >= -outHalf && distToEnd < outHalf && nextViseme !== currentViseme) {
      const alpha = smoothstep01((outHalf - distToEnd) / (2 * outHalf));
      addVisemeContribution(weights, currentViseme, 1 - alpha);
      addVisemeContribution(weights, nextViseme, alpha);
      return weights;
    }
  } else if (nextCue && nextCue.start - timeSec <= halfBlend) {
    const inHalf = Math.min(halfBlend, (nextCue.end - nextCue.start) * 0.45);
    const dist = timeSec - nextCue.start;
    if (dist >= -inHalf) {
      const alpha = smoothstep01((dist + inHalf) / (2 * inHalf));
      addVisemeContribution(weights, 'X', 1 - alpha);
      addVisemeContribution(weights, nextCue.value, alpha);
      return weights;
    }
  }

  addVisemeContribution(weights, currentViseme, 1);
  return weights;
}

function addVisemeContribution(
  target: VisemeWeights,
  viseme: RhubarbViseme,
  weight: number,
): void {
  const key = `viseme_${viseme}` as VisemeShapekeyName;
  target[key] += weight;
  target.jawOpen += VISEME_JAW_OPEN[viseme] * weight;
}

/**
 * Generates procedural amplitude-driven viseme weights as graceful fallback when a voice line
 * has no `<id>.lipsync.json` yet (e.g. legacy audio files).
 */
export function synthesizeFallbackVisemes(
  speechLevel: number,
  timeSec: number,
): VisemeWeights {
  const weights: VisemeWeights = {
    viseme_A: 0,
    viseme_B: 0,
    viseme_C: 0,
    viseme_D: 0,
    viseme_E: 0,
    viseme_F: 0,
    viseme_G: 0,
    viseme_H: 0,
    viseme_X: 0,
    jawOpen: 0,
  };

  const level = Math.max(0, Math.min(1, speechLevel));
  if (level < 0.04) {
    weights.viseme_X = 1;
    return weights;
  }

  const syll = Math.sin(timeSec * 14.5) * 0.5 + 0.5;
  const round = Math.sin(timeSec * 8.3 + 1.4) * 0.5 + 0.5;

  if (level > 0.58) {
    addVisemeContribution(weights, syll > 0.45 ? 'D' : 'C', level);
    addVisemeContribution(weights, 'X', 1 - level);
  } else if (level > 0.28) {
    addVisemeContribution(weights, round > 0.55 ? 'E' : 'B', level * 0.85);
    addVisemeContribution(weights, 'C', level * 0.15);
    addVisemeContribution(weights, 'X', 1 - level);
  } else {
    addVisemeContribution(weights, syll > 0.5 ? 'F' : 'A', level);
    addVisemeContribution(weights, 'X', 1 - level);
  }

  return weights;
}

/**
 * Exponentially blends current viseme weights toward target weights with coarticulation time constant.
 */
export function dampVisemeWeights(
  current: VisemeWeights,
  target: VisemeWeights,
  dt: number,
  coarticulationSec = DEFAULT_COARTICULATION_SEC,
): void {
  const tau = Math.max(0.015, coarticulationSec * 0.5);
  const alpha = 1 - Math.exp(-dt / tau);
  for (const v of RHUBARB_VISEMES) {
    const key = `viseme_${v}` as VisemeShapekeyName;
    current[key] += (target[key] - current[key]) * alpha;
  }
  current.jawOpen += (target.jawOpen - current.jawOpen) * alpha;
}

/**
 * Initializes a deterministic blink schedule from `SeededRng`.
 */
export function createBlinkState(rng: SeededRng, initialTimeSec = 0): BlinkState {
  return {
    nextBlinkAt: initialTimeSec + rng.range(1.2, 3.8),
    blinkStartAt: -1,
    blinkEndAt: -1,
    blinkDuration: 0.165,
    pendingDoubleBlink: false,
  };
}

/**
 * Advances deterministic eye blink state (asymmetric fast-close / soft-open curve + occasional double-blink).
 * Returns blink weight in [0, 1].
 */
export function evaluateBlinkWeight(
  state: BlinkState,
  timeSec: number,
  rng: SeededRng,
): number {
  if (timeSec >= state.nextBlinkAt) {
    state.blinkStartAt = timeSec;
    state.blinkDuration = rng.range(0.145, 0.19);
    state.blinkEndAt = timeSec + state.blinkDuration;

    if (state.pendingDoubleBlink) {
      state.pendingDoubleBlink = false;
      state.nextBlinkAt = state.blinkEndAt + rng.range(2.6, 5.4);
    } else if (rng.next() < 0.14) {
      // Natural occasional double-blink (~14% chance)
      state.pendingDoubleBlink = true;
      state.nextBlinkAt = state.blinkEndAt + rng.range(0.14, 0.24);
    } else {
      state.nextBlinkAt = state.blinkEndAt + rng.range(2.4, 5.6);
    }
  }

  if (timeSec >= state.blinkStartAt && timeSec < state.blinkEndAt && state.blinkDuration > 0) {
    const u = (timeSec - state.blinkStartAt) / state.blinkDuration;
    // Fast lid closure (first 34%), softer opening (remaining 66%)
    if (u < 0.34) {
      return smoothstep01(u / 0.34);
    }
    return 1 - smoothstep01((u - 0.34) / 0.66);
  }

  return 0;
}

/**
 * Maps Ink `# emotion:<Stimmung>` tags (Bibel §9 / dialog.ink) to Bibel §5 eyebrow & mouth shapekeys.
 */
export function mapEmotionToFacialExpression(
  emotion: string | null | undefined,
): FacialExpressionWeights {
  if (!emotion) return createNeutralExpression();

  const e = emotion.trim().toLowerCase();
  if (!e) return createNeutralExpression();

  const w = createNeutralExpression();

  // Breathless, urgent, overwhelmed, pleading, shaken
  if (
    e.includes('atemlos') ||
    e.includes('flehend') ||
    e.includes('ueberwaeltigt') ||
    e.includes('überwältigt') ||
    e.includes('dringlich') ||
    e.includes('aufgewuehlt') ||
    e.includes('gehetzt') ||
    e.includes('ergreifend') ||
    e.includes('zitternd')
  ) {
    w.browInnerUp = Math.max(w.browInnerUp, 0.72);
    w.mouthFrown = Math.max(w.mouthFrown, 0.18);
  }

  // Deeply shaken, quiet shock, dazed, whispering
  if (
    e.includes('erschuettert') ||
    e.includes('erschüttert') ||
    e.includes('benommen') ||
    e.includes('fluesternd') ||
    e.includes('stockend')
  ) {
    w.browInnerUp = Math.max(w.browInnerUp, 0.52);
    w.mouthFrown = Math.max(w.mouthFrown, 0.24);
  }

  // Calm deep stillness / pensive / touched
  if (
    e.includes('ruhig_tief') ||
    e.includes('klar_still') ||
    e.includes('still_ehrlich') ||
    e.includes('nachdenklich') ||
    e.includes('beruehrt')
  ) {
    w.browInnerUp = Math.max(w.browInnerUp, 0.3);
  }

  // Skeptical, grumpy, focused, indignant
  if (
    e.includes('brummig') ||
    e.includes('skeptisch') ||
    e.includes('konzentriert') ||
    e.includes('knorrig') ||
    e.includes('entruestet') ||
    e.includes('entrüstet') ||
    e.includes('nuechtern')
  ) {
    w.browDown = Math.max(w.browDown, e.includes('konzentriert') ? 0.42 : 0.62);
    if (e.includes('brummig') || e.includes('skeptisch')) {
      w.mouthFrown = Math.max(w.mouthFrown, 0.22);
    }
  }

  // Laughing, smiling, amused, warm, teasing, friendly
  if (
    e.includes('lachend') ||
    e.includes('amuesiert') ||
    e.includes('amüsiert') ||
    e.includes('heiter') ||
    e.includes('neckend') ||
    e.includes('schmunzelnd') ||
    e.includes('warm') ||
    e.includes('herzlich') ||
    e.includes('freundlich') ||
    e.includes('stolz')
  ) {
    w.mouthSmile = Math.max(
      w.mouthSmile,
      e.includes('lachend') ? 0.72 : e.includes('schmunzelnd') || e.includes('amuesiert') ? 0.5 : 0.36,
    );
    if (e.includes('ueberrascht') || e.includes('neugierig') || e.includes('verdutzt')) {
      w.browInnerUp = Math.max(w.browInnerUp, 0.45);
    }
  }

  // Surprised / curious standalone
  if (
    (e.includes('ueberrascht') || e.includes('neugierig') || e.includes('verdutzt')) &&
    w.browInnerUp < 0.38
  ) {
    w.browInnerUp = 0.42;
  }

  // Clamp all weights to [0, 1]
  w.browInnerUp = Math.max(0, Math.min(1, w.browInnerUp));
  w.browDown = Math.max(0, Math.min(1, w.browDown));
  w.mouthSmile = Math.max(0, Math.min(1, w.mouthSmile));
  w.mouthFrown = Math.max(0, Math.min(1, w.mouthFrown));

  return w;
}

/**
 * Fetches & caches `<id>.lipsync.json` files gracefully (never throws on 404).
 */
export class LipsyncCache {
  private cache = new Map<string, LipsyncData | null>();
  private inflight = new Map<string, Promise<LipsyncData | null>>();

  public getCached(voiceId: string): LipsyncData | null {
    return this.cache.get(voiceId) ?? null;
  }

  public setCached(voiceId: string, data: LipsyncData | null): void {
    this.cache.set(voiceId, data);
  }

  public async loadForAudioFile(voiceId: string, audioFileUrl: string): Promise<LipsyncData | null> {
    if (this.cache.has(voiceId)) {
      return this.cache.get(voiceId) ?? null;
    }
    const existing = this.inflight.get(voiceId);
    if (existing) return existing;

    const lipsyncUrl = resolveLipsyncUrlFromAudioFile(audioFileUrl);
    const promise = (async () => {
      try {
        const res = await fetch(lipsyncUrl);
        if (!res.ok) {
          this.cache.set(voiceId, null);
          return null;
        }
        const raw = (await res.json()) as unknown;
        const parsed = parseLipsyncJson(raw);
        this.cache.set(voiceId, parsed);
        return parsed;
      } catch {
        this.cache.set(voiceId, null);
        return null;
      } finally {
        this.inflight.delete(voiceId);
      }
    })();

    this.inflight.set(voiceId, promise);
    return promise;
  }

  public clear(): void {
    this.cache.clear();
    this.inflight.clear();
  }
}
