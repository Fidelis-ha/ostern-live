import { describe, expect, it } from 'vitest';
import {
  FOCUS_DUCK_GAIN,
  FOCUS_HIGHLIGHT_GAIN,
  computeFocusMixState,
  dbToGain,
  gainToDb,
  parseAmbientManifest,
  type FocusZoneSample,
} from '../src/game/audioMixer';

const COURTYARD_ZONES: FocusZoneSample[] = [
  { id: 'WaterTrough', x: 0.0, z: 3.85, radius: 3.5 },
  { id: 'CourtyardWell', x: 0.2, z: -0.65, radius: 3.5 },
  { id: 'CarpenterBench', x: 3.3, z: -0.9, radius: 3.5 },
];

describe('Audio Bus Focus-Mixer Logic (Bibel §9)', () => {
  it('converts decibels to linear gain accurately (-6 dB ≈ 0.501)', () => {
    expect(dbToGain(0)).toBeCloseTo(1.0, 5);
    expect(dbToGain(-6)).toBeCloseTo(0.501187, 4);
    expect(gainToDb(dbToGain(-6))).toBeCloseTo(-6, 4);
    expect(FOCUS_DUCK_GAIN).toBeCloseTo(0.501187, 4);
  });

  it('keeps ambient and zone buses un-ducked when player is far from all conversation zones', () => {
    const mix = computeFocusMixState({
      playerX: -6.0,
      playerZ: -6.0,
      camForwardX: 0,
      camForwardZ: -1,
      zones: COURTYARD_ZONES,
      activeInterviewZoneId: null,
    });

    expect(mix.focusedZoneId).toBeNull();
    expect(mix.focusStrength).toBe(0);
    expect(mix.ambientBusMultiplier).toBeCloseTo(1.0, 5);
    expect(mix.zoneMultipliers.WaterTrough).toBeCloseTo(1.0, 5);
    expect(mix.zoneMultipliers.CourtyardWell).toBeCloseTo(1.0, 5);
  });

  it('highlights focused zone and ducks surrounding ambience & other zones by ~6 dB when near and facing zone', () => {
    // Standing 1.8 m south of WaterTrough (0, 3.85) looking straight at it (+Z)
    const mix = computeFocusMixState({
      playerX: 0.0,
      playerZ: 2.05,
      camForwardX: 0,
      camForwardZ: 1,
      zones: COURTYARD_ZONES,
      activeInterviewZoneId: null,
    });

    expect(mix.focusedZoneId).toBe('WaterTrough');
    expect(mix.focusStrength).toBeGreaterThan(0.95);
    // Ambient bus ducked ~6 dB (~0.501)
    expect(gainToDb(mix.ambientBusMultiplier)).toBeCloseTo(-6.0, 0.3);
    // Focused zone highlighted (+1.6 dB)
    expect(mix.zoneMultipliers.WaterTrough).toBeCloseTo(FOCUS_HIGHLIGHT_GAIN, 2);
    // Non-focused zones ducked ~6 dB
    expect(gainToDb(mix.zoneMultipliers.CourtyardWell)).toBeCloseTo(-6.0, 0.3);
    expect(gainToDb(mix.zoneMultipliers.CarpenterBench)).toBeCloseTo(-6.0, 0.3);
  });

  it('combines proximity AND camera gaze direction (facing away reduces focus significantly)', () => {
    // Same position near WaterTrough, but facing directly away (-Z toward well)
    const facingToward = computeFocusMixState({
      playerX: 0.0,
      playerZ: 2.35,
      camForwardX: 0,
      camForwardZ: 1,
      zones: [{ id: 'WaterTrough', x: 0.0, z: 3.85, radius: 3.5 }],
      activeInterviewZoneId: null,
    });

    const facingAway = computeFocusMixState({
      playerX: 0.0,
      playerZ: 2.35,
      camForwardX: 0,
      camForwardZ: -1,
      zones: [{ id: 'WaterTrough', x: 0.0, z: 3.85, radius: 3.5 }],
      activeInterviewZoneId: null,
    });

    expect(facingToward.focusStrength).toBeGreaterThan(0.95);
    expect(facingAway.focusStrength).toBeLessThan(0.35);
    expect(facingToward.ambientBusMultiplier).toBeLessThan(facingAway.ambientBusMultiplier);
  });

  it('locks full -6 dB ducking onto the active interview zone regardless of slight camera pan', () => {
    const mix = computeFocusMixState({
      playerX: 0.4,
      playerZ: 5.5,
      camForwardX: 1,
      camForwardZ: 0,
      zones: COURTYARD_ZONES,
      activeInterviewZoneId: 'WaterTrough',
    });

    expect(mix.focusedZoneId).toBe('WaterTrough');
    expect(mix.focusStrength).toBe(1.0);
    expect(mix.ambientBusMultiplier).toBeCloseTo(FOCUS_DUCK_GAIN, 4);
    expect(mix.dialogBusMultiplier).toBeGreaterThan(1.1);
    expect(mix.zoneMultipliers.WaterTrough).toBeCloseTo(FOCUS_HIGHLIGHT_GAIN, 4);
    expect(mix.zoneMultipliers.CourtyardWell).toBeCloseTo(FOCUS_DUCK_GAIN, 4);
  });

  it('parses ambient_manifest.json preserving AUDIO_* node bindings and water trickle preservation', () => {
    const manifest = parseAmbientManifest({
      emitters: [
        {
          id: 'water_spill_loop',
          file: 'audio/ambient/water_spill_loop.ogg',
          node: 'AUDIO_WaterPitcher',
          zone: 'WaterTrough',
          bus: 'zones',
          volume: 0.72,
          refDistance: 1.5,
        },
        {
          id: 'courtyard_open_air',
          file: 'audio/ambient/courtyard_open_air.ogg',
          bus: 'ambient',
          positional: false,
          volume: 0.45,
        },
      ],
    });

    expect(manifest.emitters).toHaveLength(2);
    expect(manifest.emitters[0].node).toBe('AUDIO_WaterPitcher');
    expect(manifest.emitters[0].preserveInZoneFocus).toBe(true);
    expect(manifest.emitters[1].positional).toBe(false);
    expect(manifest.emitters[1].bus).toBe('ambient');
  });
});
