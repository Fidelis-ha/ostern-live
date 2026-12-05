/**
 * Audio Bus Mixer & Spatial Focus-Zone Ducking Math (Bibel §2 & §9)
 *
 * Pure, deterministic mixing logic separated from Web Audio API nodes so it can be
 * thoroughly unit-tested in Vitest and reused by both real-time playback and offline HQ export.
 *
 * Buses:
 * - `ambient`: global courtyard open-air murmur
 * - `zones`: spatial zone loops (`AUDIO_*` empties + `ambient_manifest.json`)
 * - `dialog`: character voice lines
 * - `ui`: footsteps & subtle Story-Cam UI feedback
 *
 * Focus logic (Bibel §9):
 * - Evaluates BOTH proximity (`distance < radius`, default 3.5 m) AND camera gaze direction.
 * - Highlights the focused conversation zone & dialog while ducking surrounding courtyard
 *   ambience and non-focused zones by ~6 dB (`dbToGain(-6) ≈ 0.501`).
 * - Preserves persistent water trickle at the spilled pitcher (`WaterTrough`) so the stillness
 *   at the trough remains acoustically tangible.
 */

export type AudioBusId = 'ambient' | 'zones' | 'dialog' | 'ui';

export interface AmbientManifestEmitter {
  id: string;
  file: string;
  /** Optional `AUDIO_*` empty name in the GLB (e.g., `AUDIO_WaterPitcher`). */
  node?: string;
  /** Optional associated zone ID (e.g., `WaterTrough`, `CourtyardWell`, `CarpenterBench`). */
  zone?: string;
  /** Bus routing (`ambient` for global loops, `zones` for positional loops). */
  bus?: 'ambient' | 'zones';
  positional?: boolean;
  loop?: boolean;
  volume?: number;
  refDistance?: number;
  maxDistance?: number;
  rolloffFactor?: number;
  /** If true, stays un-ducked when its zone is focused (e.g. spilled water pitcher). */
  preserveInZoneFocus?: boolean;
  /** Optional fallback world position if `AUDIO_*` empty is absent. */
  position?: [number, number, number];
}

export interface AmbientManifest {
  emitters: AmbientManifestEmitter[];
}

export interface FocusZoneSample {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export interface FocusMixInput {
  playerX: number;
  playerZ: number;
  /** Normalized horizontal camera forward vector (XZ). */
  camForwardX: number;
  camForwardZ: number;
  zones: readonly FocusZoneSample[];
  activeInterviewZoneId: string | null;
}

export interface FocusMixResult {
  focusedZoneId: string | null;
  /** Focus intensity [0..1] combining proximity & gaze alignment (1.0 during active interview). */
  focusStrength: number;
  /** Target multiplier for the `ambient` bus (1.0 unfocussed -> ~0.501 / -6 dB when focused). */
  ambientBusMultiplier: number;
  /** Target multiplier for the `dialog` bus (1.0 -> ~1.12 when focused). */
  dialogBusMultiplier: number;
  /** Per-zone gain multipliers (focused zone highlighted, other zones ducked ~6 dB). */
  zoneMultipliers: Record<string, number>;
}

/** -6 dB attenuation factor (~0.5012 linear gain) per Bibel §9. */
export const FOCUS_DUCK_DB = -6.0;
export const FOCUS_DUCK_GAIN = dbToGain(FOCUS_DUCK_DB);

/** Subtle highlight boost for the focused conversation zone (+1.6 dB ≈ 1.20x). */
export const FOCUS_HIGHLIGHT_DB = 1.6;
export const FOCUS_HIGHLIGHT_GAIN = dbToGain(FOCUS_HIGHLIGHT_DB);

export function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

export function gainToDb(gain: number): number {
  return 20 * Math.log10(Math.max(1e-6, gain));
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep01(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

/**
 * Pure focus-mixer calculation combining distance (< radius, default 3.5 m)
 * and camera gaze direction toward each zone.
 */
export function computeFocusMixState(input: FocusMixInput): FocusMixResult {
  const fwdLen = Math.hypot(input.camForwardX, input.camForwardZ);
  const fx = fwdLen > 1e-4 ? input.camForwardX / fwdLen : 0;
  const fz = fwdLen > 1e-4 ? input.camForwardZ / fwdLen : -1;

  let bestZoneId: string | null = null;
  let bestFocus = 0;

  if (input.activeInterviewZoneId) {
    bestZoneId = input.activeInterviewZoneId;
    bestFocus = 1.0;
  } else {
    for (const zone of input.zones) {
      const dx = zone.x - input.playerX;
      const dz = zone.z - input.playerZ;
      const dist = Math.hypot(dx, dz);

      // Soft outer ramp begins 1.0 m outside zone.radius, reaches full proximity inside radius * 0.72
      const outerRadius = zone.radius + 0.8;
      if (dist >= outerRadius) continue;

      const proximityFactor =
        dist <= zone.radius * 0.7
          ? 1.0
          : smoothstep01((outerRadius - dist) / (outerRadius - zone.radius * 0.7));

      // Gaze alignment: looking directly at zone (dot >= 0.75) gives 1.0; looking perpendicular (dot = 0) gives ~0.35; looking away (dot < -0.2) gives 0.15
      let gazeFactor = 1.0;
      if (dist > 0.35) {
        const dot = (dx / dist) * fx + (dz / dist) * fz;
        const aligned = clamp01((dot + 0.25) / 1.05);
        gazeFactor = 0.2 + 0.8 * smoothstep01(aligned);
      }

      // Hard zone threshold: full focus requires being inside zone.radius (3.5 m) AND looking toward it
      const insideBonus = dist <= zone.radius ? 1.0 : 0.45;
      const combined = clamp01(proximityFactor * gazeFactor * insideBonus);

      if (combined > bestFocus) {
        bestFocus = combined;
        bestZoneId = zone.id;
      }
    }
  }

  // Smoothly interpolate ambient bus between 0 dB (1.0) and -6 dB (~0.5012)
  const ambientBusMultiplier = 1.0 + (FOCUS_DUCK_GAIN - 1.0) * bestFocus;
  const dialogBusMultiplier = 1.0 + 0.14 * bestFocus;

  const zoneMultipliers: Record<string, number> = {};
  for (const zone of input.zones) {
    if (!bestZoneId || bestFocus < 0.01) {
      zoneMultipliers[zone.id] = 1.0;
    } else if (zone.id === bestZoneId) {
      // Focused zone is slightly highlighted (+1.6 dB)
      zoneMultipliers[zone.id] = 1.0 + (FOCUS_HIGHLIGHT_GAIN - 1.0) * bestFocus;
    } else {
      // Other zones duck by ~6 dB just like the ambient bed
      zoneMultipliers[zone.id] = 1.0 + (FOCUS_DUCK_GAIN - 1.0) * bestFocus;
    }
  }

  return {
    focusedZoneId: bestFocus >= 0.15 ? bestZoneId : null,
    focusStrength: bestFocus,
    ambientBusMultiplier,
    dialogBusMultiplier,
    zoneMultipliers,
  };
}

/**
 * Parses `ambient_manifest.json` cleanly across array or `{ emitters: [...] }` or keyed map shapes.
 */
export function parseAmbientManifest(raw: unknown): AmbientManifest {
  if (!raw || typeof raw !== 'object') {
    return { emitters: [] };
  }

  const list: unknown[] = Array.isArray(raw)
    ? raw
    : Array.isArray((raw as Record<string, unknown>).emitters)
      ? ((raw as Record<string, unknown>).emitters as unknown[])
      : Array.isArray((raw as Record<string, unknown>).loops)
        ? ((raw as Record<string, unknown>).loops as unknown[])
        : [];

  const emitters: AmbientManifestEmitter[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.id !== 'string' || typeof rec.file !== 'string') continue;

    const posRaw = rec.position;
    const position: [number, number, number] | undefined =
      Array.isArray(posRaw) &&
      posRaw.length === 3 &&
      posRaw.every((n) => typeof n === 'number' && Number.isFinite(n))
        ? [posRaw[0], posRaw[1], posRaw[2]]
        : undefined;

    emitters.push({
      id: rec.id,
      file: rec.file,
      node: typeof rec.node === 'string' ? rec.node : undefined,
      zone: typeof rec.zone === 'string' ? rec.zone : undefined,
      bus: rec.bus === 'ambient' || rec.bus === 'zones' ? rec.bus : undefined,
      positional: typeof rec.positional === 'boolean' ? rec.positional : true,
      loop: typeof rec.loop === 'boolean' ? rec.loop : true,
      volume: typeof rec.volume === 'number' ? rec.volume : 0.6,
      refDistance: typeof rec.refDistance === 'number' ? rec.refDistance : 2.2,
      maxDistance: typeof rec.maxDistance === 'number' ? rec.maxDistance : 16.0,
      rolloffFactor: typeof rec.rolloffFactor === 'number' ? rec.rolloffFactor : 1.35,
      preserveInZoneFocus:
        typeof rec.preserveInZoneFocus === 'boolean'
          ? rec.preserveInZoneFocus
          : rec.id.includes('water') || rec.zone === 'WaterTrough',
      position,
    });
  }

  return { emitters };
}
