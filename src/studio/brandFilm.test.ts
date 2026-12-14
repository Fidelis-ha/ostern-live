import { describe, expect, it } from 'vitest';
import {
  BRAND_FILM_DURATION_SEC,
  BRAND_SCENES,
  STUDIO_CLIP_SLOTS,
  computeBrandFilmFocusSplit,
  formatBrandTimecode,
  formatVttTimestamp,
  generateBrandFilmWebVtt,
  getBrandSceneAtTime,
} from './brandFilm';

describe('brandFilm storyboard & WebVTT', () => {
  it('forms a contiguous 0..54s timeline within the 45-60s target', () => {
    expect(BRAND_FILM_DURATION_SEC).toBeGreaterThanOrEqual(45);
    expect(BRAND_FILM_DURATION_SEC).toBeLessThanOrEqual(60);
    expect(BRAND_SCENES).toHaveLength(7);
    expect(BRAND_SCENES[0].startSec).toBe(0);
    for (let i = 1; i < BRAND_SCENES.length; i++) {
      expect(BRAND_SCENES[i].startSec).toBe(BRAND_SCENES[i - 1].endSec);
    }
    expect(BRAND_SCENES[BRAND_SCENES.length - 1].endSec).toBe(BRAND_FILM_DURATION_SEC);
  });

  it('focuses heavily on Goal & Key Feature (>= 75%) and keeps Path ultra-concise (<= 15%)', () => {
    const split = computeBrandFilmFocusSplit();
    expect(split.goalSec).toBe(42);
    expect(split.pathSec).toBe(5);
    expect(split.joinSec).toBe(7);
    expect(split.goalShare).toBeGreaterThanOrEqual(0.75);
    expect(split.pathShare).toBeLessThanOrEqual(0.15);
  });

  it('covers Maundy Thursday, Good Friday (with music silence window), and Easter Morning', () => {
    const thursday = BRAND_SCENES.find((s) => s.id === 'thursday');
    const friday = BRAND_SCENES.find((s) => s.id === 'friday');
    const easter = BRAND_SCENES.find((s) => s.id === 'easter');

    expect(thursday).toBeDefined();
    expect(friday).toBeDefined();
    expect(easter).toBeDefined();
    expect(friday?.musicSilenceWindow).toBeDefined();
    expect(
      (friday!.musicSilenceWindow!.endSec - friday!.musicSilenceWindow!.startSec),
    ).toBeGreaterThanOrEqual(2);
    expect(STUDIO_CLIP_SLOTS).toHaveLength(5);
    for (const slot of STUDIO_CLIP_SLOTS) {
      expect(slot.flowPrompt.toLowerCase()).toContain('no background music');
    }
  });

  it('produces valid WebVTT cues for all 7 scenes', () => {
    const vtt = generateBrandFilmWebVtt();
    expect(vtt.startsWith('WEBVTT\n')).toBe(true);
    expect(vtt).toContain('00:00:00.900 --> 00:00:06.400');
    expect(vtt).toContain('ostern-live.de');
    expect(formatVttTimestamp(52.8)).toBe('00:00:52.800');
  });

  it('handles scene lookup and timecode formatting bounds cleanly', () => {
    expect(getBrandSceneAtTime(-1).scene.id).toBe('hook');
    expect(getBrandSceneAtTime(10).scene.id).toBe('thursday');
    expect(getBrandSceneAtTime(20).scene.id).toBe('friday');
    expect(getBrandSceneAtTime(30).scene.id).toBe('easter');
    expect(getBrandSceneAtTime(44).scene.id).toBe('path');
    expect(getBrandSceneAtTime(54).scene.id).toBe('join');
    expect(formatBrandTimecode(0)).toBe('00:00');
    expect(formatBrandTimecode(54)).toBe('00:54');
  });
});
