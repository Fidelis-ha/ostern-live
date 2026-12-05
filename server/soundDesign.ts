/**
 * Pure Node.js 48kHz 16-bit stereo studio audio synthesizer for the 54-second
 * ostern-live.de brand film.
 *
 * Produces TWO clean, brand-studio WAV stems with ZERO old demo audio:
 *  1. studio_score.wav: Restrained minimal felt-piano + warm cello/ambient pad
 *     brand score that intentionally drops to complete silence during Good
 *     Friday (18.8s - 21.4s) so the viewer experiences the music-free realism
 *     of the finished app.
 *  2. studio_sfx_atmo.wav: Crisp modern smartphone push-notification pings +
 *     subtle spatial nocturnal, alley, and bright spring-morning air beds.
 */

import fs from 'node:fs';
import path from 'node:path';
import { BRAND_FILM_DURATION_SEC } from '../src/studio/brandFilm.ts';

const SAMPLE_RATE = 48000;
const CHANNELS = 2;

function clampSample(v: number): number {
  if (v > 0.96) return 0.96;
  if (v < -0.96) return -0.96;
  return v;
}

function writeStereoWav(filePath: string, left: Float32Array, right: Float32Array): void {
  const numFrames = left.length;
  const dataBytes = numFrames * CHANNELS * 2;
  const buffer = Buffer.alloc(44 + dataBytes);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(CHANNELS, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * CHANNELS * 2, 28);
  buffer.writeUInt16LE(CHANNELS * 2, 32);
  buffer.writeUInt16LE(16, 34); // bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataBytes, 40);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = Math.round(clampSample(left[i]) * 32767);
    const r = Math.round(clampSample(right[i]) * 32767);
    buffer.writeInt16LE(l, offset);
    buffer.writeInt16LE(r, offset + 2);
    offset += 4;
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Adds a warm intimate felt-piano note with soft hammer transient,
 * gently rolled-off harmonics, and natural stereo panning.
 */
function addFeltPianoNote(
  left: Float32Array,
  right: Float32Array,
  startSec: number,
  durationSec: number,
  midi: number,
  velocity: number,
  pan: number,
): void {
  const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const totalSamples = Math.floor((durationSec + 1.4) * SAMPLE_RATE);
  const endIdx = Math.min(left.length, startIdx + totalSamples);
  const freq = midiToHz(midi);

  const lGain = Math.cos(((pan + 1) * Math.PI) / 4);
  const rGain = Math.sin(((pan + 1) * Math.PI) / 4);

  const twoPiF = 2 * Math.PI * freq;
  const decayRate = 1.15 / Math.max(0.8, durationSec * 0.55);

  for (let i = startIdx; i < endIdx; i++) {
    const t = (i - startIdx) / SAMPLE_RATE;
    const attack = t < 0.022 ? t / 0.022 : 1.0;
    const releaseStart = durationSec;
    const releaseEnv =
      t > releaseStart ? Math.exp(-(t - releaseStart) * 3.8) : 1.0;
    const sustainEnv = Math.exp(-t * decayRate);

    // Felt piano timbre: rich warm fundamental, gentle 2nd & subtle 3rd harmonic
    const h1 = Math.sin(twoPiF * t);
    const h2 = 0.24 * Math.sin(twoPiF * 2 * t + 0.15) * Math.exp(-t * 1.4);
    const h3 = 0.06 * Math.sin(twoPiF * 3 * t + 0.3) * Math.exp(-t * 2.6);
    const body = (h1 + h2 + h3) * attack * sustainEnv * releaseEnv * velocity;

    left[i] += body * lGain;
    right[i] += body * rGain;
  }
}

/**
 * Adds a warm sustained cello / ambient pad chord with smooth fade-in/out.
 */
function addWarmPadChord(
  left: Float32Array,
  right: Float32Array,
  startSec: number,
  endSec: number,
  midiNotes: readonly number[],
  gain: number,
): void {
  const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const endIdx = Math.min(left.length, Math.floor(endSec * SAMPLE_RATE));
  const dur = Math.max(0.5, endSec - startSec);
  const fadeIn = Math.min(1.6, dur * 0.35);
  const fadeOut = Math.min(1.8, dur * 0.35);

  const freqs = midiNotes.map(midiToHz);
  const norm = gain / Math.max(1, Math.sqrt(freqs.length));

  for (let i = startIdx; i < endIdx; i++) {
    const t = (i - startIdx) / SAMPLE_RATE;
    let env = 1.0;
    if (t < fadeIn) env = 0.5 - 0.5 * Math.cos((Math.PI * t) / fadeIn);
    else if (t > dur - fadeOut) {
      const rem = Math.max(0, dur - t);
      env = 0.5 - 0.5 * Math.cos((Math.PI * rem) / fadeOut);
    }

    let sumL = 0;
    let sumR = 0;
    for (let n = 0; n < freqs.length; n++) {
      const f = freqs[n];
      const slowDetune = 1 + 0.0012 * Math.sin(2 * Math.PI * (0.18 + n * 0.07) * t);
      const wL = 2 * Math.PI * f * slowDetune * t;
      const wR = 2 * Math.PI * f * (2 - slowDetune) * t + 0.4 * n;
      const sL = Math.sin(wL) + 0.16 * Math.sin(wL * 2);
      const sR = Math.sin(wR) + 0.16 * Math.sin(wR * 2);
      sumL += sL;
      sumR += sR;
    }

    left[i] += sumL * env * norm;
    right[i] += sumR * env * norm;
  }
}

/**
 * Applies a subtle warm studio room reverb (multi-tap early reflections +
 * smooth stereo feedback comb network) to a stereo buffer in place.
 */
function applyStudioReverb(
  left: Float32Array,
  right: Float32Array,
  wetMix: number,
): void {
  const len = left.length;
  const delayL1 = Math.floor(0.037 * SAMPLE_RATE);
  const delayR1 = Math.floor(0.043 * SAMPLE_RATE);
  const delayL2 = Math.floor(0.079 * SAMPLE_RATE);
  const delayR2 = Math.floor(0.097 * SAMPLE_RATE);

  const wetL = new Float32Array(len);
  const wetR = new Float32Array(len);

  let lpL = 0;
  let lpR = 0;

  for (let i = 0; i < len; i++) {
    const tapL =
      (i >= delayL1 ? left[i - delayL1] * 0.42 + wetR[i - delayL1] * 0.34 : 0) +
      (i >= delayL2 ? right[i - delayL2] * 0.28 + wetL[i - delayL2] * 0.26 : 0);
    const tapR =
      (i >= delayR1 ? right[i - delayR1] * 0.42 + wetL[i - delayR1] * 0.34 : 0) +
      (i >= delayR2 ? left[i - delayR2] * 0.28 + wetR[i - delayR2] * 0.26 : 0);

    // Gentle low-pass damping for warm studio hall decay
    lpL = lpL * 0.62 + tapL * 0.38;
    lpR = lpR * 0.62 + tapR * 0.38;
    wetL[i] = lpL;
    wetR[i] = lpR;
  }

  const dry = 1 - wetMix * 0.35;
  for (let i = 0; i < len; i++) {
    left[i] = left[i] * dry + wetL[i] * wetMix;
    right[i] = right[i] * dry + wetR[i] * wetMix;
  }
}

/**
 * Applies the intentional Good Friday music silence window (18.8s - 21.4s)
 * with smooth 220ms musical fade-out and 350ms re-entry.
 */
function applyGoodFridaySilenceDuck(
  left: Float32Array,
  right: Float32Array,
): void {
  const fadeOutStart = 18.45;
  const silenceStart = 18.8;
  const silenceEnd = 21.4;
  const fadeInEnd = 21.85;

  const s0 = Math.floor(fadeOutStart * SAMPLE_RATE);
  const s1 = Math.floor(fadeInEnd * SAMPLE_RATE);

  for (let i = s0; i < Math.min(left.length, s1); i++) {
    const t = i / SAMPLE_RATE;
    let mult = 1.0;
    if (t >= silenceStart && t <= silenceEnd) {
      mult = 0.0;
    } else if (t > fadeOutStart && t < silenceStart) {
      const p = (t - fadeOutStart) / (silenceStart - fadeOutStart);
      mult = 0.5 + 0.5 * Math.cos(Math.PI * p);
    } else if (t > silenceEnd && t < fadeInEnd) {
      const p = (t - silenceEnd) / (fadeInEnd - silenceEnd);
      mult = 0.5 - 0.5 * Math.cos(Math.PI * p);
    }
    left[i] *= mult;
    right[i] *= mult;
  }
}

/**
 * Generates studio_score.wav (54.0s).
 */
export function generateStudioScoreWav(outputPath: string): void {
  const totalFrames = Math.round(BRAND_FILM_DURATION_SEC * SAMPLE_RATE);
  const left = new Float32Array(totalFrames);
  const right = new Float32Array(totalFrames);

  // Warm pad architecture across all 7 scenes
  // Scene 1 (0-7s): Quiet dusk anticipation (Dm9)
  addWarmPadChord(left, right, 0.3, 7.6, [50, 57, 64, 65], 0.14);
  // Scene 2 (7-16s): Gründonnerstag night garden (BbMaj7 -> Am7)
  addWarmPadChord(left, right, 7.0, 12.2, [46, 53, 57, 62], 0.15);
  addWarmPadChord(left, right, 11.6, 16.4, [45, 52, 57, 60], 0.14);
  // Scene 3 (16-25s): Karfreitag solemn low pedal before & after the 18.8-21.4s silence
  addWarmPadChord(left, right, 16.0, 18.9, [45, 50, 57], 0.11);
  addWarmPadChord(left, right, 21.3, 25.4, [45, 50, 57, 62], 0.12);
  // Scene 4 (25-36s): Ostermorgen bright sunlit spring lift (DMaj9 -> GMaj7 -> Aadd9)
  addWarmPadChord(left, right, 25.1, 30.8, [50, 57, 61, 66], 0.16);
  addWarmPadChord(left, right, 30.2, 36.4, [43, 55, 59, 66], 0.16);
  // Scene 5 (36-42s): Wide Jerusalem horizon (Bm7 -> A6)
  addWarmPadChord(left, right, 35.8, 39.3, [47, 54, 57, 62], 0.16);
  addWarmPadChord(left, right, 38.8, 42.5, [45, 52, 57, 61], 0.16);
  // Scene 6 (42-47s): Concise path forward (Gmaj7 -> A)
  addWarmPadChord(left, right, 42.0, 47.4, [43, 50, 59, 62], 0.14);
  // Scene 7 (47-54s): Serene resolved Dadd9 closing chord
  addWarmPadChord(left, right, 46.9, 53.6, [50, 57, 62, 66, 64], 0.17);

  // Sparse, tasteful felt-piano motifs (minimal Apple/Leica commercial restraint)
  const pianoEvents: Array<[number, number, number, number, number]> = [
    // [startSec, durSec, midi, velocity, pan]
    // Scene 1: Evening living room
    [0.8, 3.0, 62, 0.16, -0.2],
    [2.4, 2.8, 69, 0.14, 0.25],
    [4.1, 3.2, 65, 0.15, -0.15],
    [5.6, 2.2, 64, 0.12, 0.2],

    // Scene 2: Gründonnerstag · 21:42
    [7.2, 3.5, 58, 0.17, -0.25],
    [8.6, 2.6, 65, 0.15, 0.2],
    [10.2, 2.8, 69, 0.14, -0.1],
    [12.0, 3.2, 57, 0.16, -0.2],
    [13.4, 2.5, 64, 0.14, 0.25],
    [14.8, 2.2, 60, 0.12, 0.0],

    // Scene 3: Karfreitag · 15:00 (only sparse notes outside silence window)
    [16.6, 2.1, 50, 0.14, -0.15],
    [17.5, 1.4, 57, 0.11, 0.15],
    // 18.8s - 21.4s = complete musical silence!
    [22.0, 2.8, 57, 0.13, -0.1],
    [23.5, 2.2, 62, 0.14, 0.15],

    // Scene 4: Ostermorgen · 08:14 (bright, warm D-major spring daylight)
    [25.6, 3.2, 62, 0.18, -0.2],
    [26.8, 2.6, 66, 0.17, 0.25],
    [28.0, 2.8, 69, 0.18, -0.1],
    [29.4, 3.0, 73, 0.15, 0.3],
    [30.9, 3.2, 67, 0.18, -0.2],
    [32.2, 2.6, 71, 0.16, 0.2],
    [33.6, 2.8, 74, 0.16, -0.15],
    [34.9, 2.5, 69, 0.14, 0.15],

    // Scene 5: Die ganze Karwoche
    [36.3, 3.0, 71, 0.17, -0.2],
    [37.7, 2.8, 69, 0.16, 0.2],
    [39.2, 3.0, 66, 0.16, -0.15],
    [40.6, 2.6, 64, 0.14, 0.15],

    // Scene 6: Der Weg (clean pulse)
    [42.4, 2.6, 62, 0.15, -0.2],
    [43.8, 2.4, 67, 0.15, 0.2],
    [45.2, 2.6, 69, 0.16, 0.0],

    // Scene 7: Mach Ostern erlebbar (resolved, open, warm)
    [47.3, 4.5, 62, 0.19, -0.2],
    [48.2, 4.2, 66, 0.17, 0.25],
    [49.1, 4.4, 74, 0.16, 0.1],
    [50.6, 3.2, 69, 0.13, -0.1],
  ];

  for (const [start, dur, midi, vel, pan] of pianoEvents) {
    addFeltPianoNote(left, right, start, dur, midi, vel, pan);
  }

  applyStudioReverb(left, right, 0.36);
  applyGoodFridaySilenceDuck(left, right);

  // Smooth master fade-in (0.4s) & fade-out (1.2s)
  const fadeInSamples = Math.floor(0.4 * SAMPLE_RATE);
  const fadeOutSamples = Math.floor(1.2 * SAMPLE_RATE);
  for (let i = 0; i < fadeInSamples; i++) {
    const g = i / fadeInSamples;
    left[i] *= g;
    right[i] *= g;
  }
  for (let i = 0; i < fadeOutSamples; i++) {
    const idx = totalFrames - 1 - i;
    const g = i / fadeOutSamples;
    left[idx] *= g;
    right[idx] *= g;
  }

  writeStereoWav(outputPath, left, right);
}

/**
 * Adds a sleek modern smartphone push notification ping (pure glass dual-tone
 * + optional gentle haptic vibration pulse).
 */
function addPushNotificationCue(
  left: Float32Array,
  right: Float32Array,
  startSec: number,
  variant: 'evening' | 'solemn' | 'morning',
): void {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const durSamples = Math.floor(1.1 * SAMPLE_RATE);
  const endIdx = Math.min(left.length, startIdx + durSamples);

  const notes =
    variant === 'evening'
      ? [
          { offset: 0.0, f: 880, amp: 0.22, decay: 7.5 },
          { offset: 0.11, f: 1318.5, amp: 0.2, decay: 6.2 },
        ]
      : variant === 'solemn'
        ? [{ offset: 0.0, f: 587.3, amp: 0.18, decay: 5.2 }]
        : [
            { offset: 0.0, f: 987.8, amp: 0.2, decay: 7.0 },
            { offset: 0.1, f: 1480.0, amp: 0.22, decay: 5.8 },
          ];

  for (let i = startIdx; i < endIdx; i++) {
    const t = (i - startIdx) / SAMPLE_RATE;
    let s = 0;
    for (const n of notes) {
      const nt = t - n.offset;
      if (nt >= 0) {
        const atk = nt < 0.004 ? nt / 0.004 : 1.0;
        const env = Math.exp(-nt * n.decay) * atk;
        s +=
          (Math.sin(2 * Math.PI * n.f * nt) +
            0.18 * Math.sin(2 * Math.PI * n.f * 2 * nt)) *
          env *
          n.amp;
      }
    }

    // Subtle soft haptic desk vibration buzz right before evening ping
    if (variant === 'evening' && t < 0.11) {
      const hEnv = Math.sin((Math.PI * t) / 0.11);
      s += Math.sin(2 * Math.PI * 112 * t) * hEnv * 0.08;
    }

    left[i] += s * 0.95;
    right[i] += s * 1.0;
  }
}

/**
 * Generates studio_sfx_atmo.wav (54.0s): clean smartphone notification pings +
 * subtle realistic ambient air/breeze/footstep texture (zero old demo audio).
 */
export function generateStudioSfxAtmoWav(outputPath: string): void {
  const totalFrames = Math.round(BRAND_FILM_DURATION_SEC * SAMPLE_RATE);
  const left = new Float32Array(totalFrames);
  const right = new Float32Array(totalFrames);

  // Deterministic PRNG for clean stereo ambient air bed
  let seed = 20270328;
  const nextRand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  let brownL = 0;
  let brownR = 0;
  let pinkL = 0;
  let pinkR = 0;

  for (let i = 0; i < totalFrames; i++) {
    const t = i / SAMPLE_RATE;
    const nL = nextRand();
    const nR = nextRand();

    brownL = brownL * 0.992 + nL * 0.018;
    brownR = brownR * 0.992 + nR * 0.018;
    pinkL = pinkL * 0.94 + nL * 0.06;
    pinkR = pinkR * 0.94 + nR * 0.06;

    // Gentle scene-aware ambient bed (never harsh, sits naturally beneath voiceover)
    let bedL = 0;
    let bedR = 0;

    if (t >= 7.0 && t < 16.0) {
      // Gründonnerstag night olive grove breeze + very soft distant crickets shimmer
      const breeze = 0.045 * (0.65 + 0.35 * Math.sin(2 * Math.PI * 0.19 * t));
      const cricketPulse =
        Math.pow(Math.max(0, Math.sin(2 * Math.PI * 3.8 * t)), 6) *
        (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.4 * t));
      const cricket =
        Math.sin(2 * Math.PI * 4180 * t) * cricketPulse * 0.0055;
      bedL = brownL * breeze + cricket * 0.7;
      bedR = brownR * breeze + cricket * 1.1;
    } else if (t >= 16.0 && t < 25.0) {
      // Karfreitag solemn wind through stone arches (slightly more present during 18.8-21.4s music drop-out)
      const inSilence = t >= 18.6 && t <= 21.6;
      const windGain = inSilence ? 0.095 : 0.055;
      const gust = 0.7 + 0.3 * Math.sin(2 * Math.PI * 0.27 * t);
      bedL = (brownL * 0.8 + pinkL * 0.14) * windGain * gust;
      bedR = (brownR * 0.8 + pinkR * 0.14) * windGain * gust;
    } else if (t >= 25.0 && t < 42.0) {
      // Ostermorgen bright open spring morning breeze
      const air = 0.045 * (0.75 + 0.25 * Math.sin(2 * Math.PI * 0.23 * t));
      bedL = (brownL * 0.55 + pinkL * 0.22) * air;
      bedR = (brownR * 0.55 + pinkR * 0.22) * air;
    } else {
      // Quiet modern studio room air
      bedL = brownL * 0.015;
      bedR = brownR * 0.015;
    }

    left[i] += bedL;
    right[i] += bedR;
  }

  // Subtle slow footsteps on limestone during Good Friday silence window (19.2s, 20.0s, 20.8s)
  for (const stepSec of [19.15, 19.95, 20.75]) {
    const idx0 = Math.floor(stepSec * SAMPLE_RATE);
    const stepSamples = Math.floor(0.11 * SAMPLE_RATE);
    for (let k = 0; k < stepSamples && idx0 + k < totalFrames; k++) {
      const st = k / SAMPLE_RATE;
      const env = Math.exp(-st * 32) * Math.sin(Math.PI * Math.min(1, st / 0.018));
      const thud = Math.sin(2 * Math.PI * 135 * st) * 0.075 + nextRand() * 0.022;
      left[idx0 + k] += thud * env;
      right[idx0 + k] += thud * env;
    }
  }

  // Delicate distant spring morning bird chirps at Ostermorgen (26.0s, 29.3s, 37.5s)
  for (const birdSec of [26.1, 29.4, 37.4]) {
    const idx0 = Math.floor(birdSec * SAMPLE_RATE);
    const chirpSamples = Math.floor(0.16 * SAMPLE_RATE);
    for (let k = 0; k < chirpSamples && idx0 + k < totalFrames; k++) {
      const bt = k / SAMPLE_RATE;
      const env = Math.sin((Math.PI * bt) / 0.16) * Math.exp(-bt * 6);
      const freq = 2750 + 620 * Math.sin(2 * Math.PI * 9 * bt);
      const chirp = Math.sin(2 * Math.PI * freq * bt) * env * 0.014;
      left[idx0 + k] += chirp * 0.6;
      right[idx0 + k] += chirp * 1.1;
    }
  }

  // Three real-time push notification cues synced with the visual notification cards
  addPushNotificationCue(left, right, 1.55, 'evening');
  addPushNotificationCue(left, right, 16.2, 'solemn');
  addPushNotificationCue(left, right, 25.25, 'morning');

  writeStereoWav(outputPath, left, right);
}
