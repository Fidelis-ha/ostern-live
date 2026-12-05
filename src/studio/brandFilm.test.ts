import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BRAND_FILM_DURATION_SEC,
  BRAND_SCENES,
  STUDIO_CLIP_SLOTS,
  computeBrandFilmFocusSplit,
  formatBrandTimecode,
  formatVttTimestamp,
  generateBrandFilmWebVtt,
  getBrandSceneAtTime,
} from './brandFilm.ts';

test('brand film scenes form a contiguous 0..54s timeline within the 45-60s target', () => {
  assert.ok(BRAND_FILM_DURATION_SEC >= 45 && BRAND_FILM_DURATION_SEC <= 60);
  assert.equal(BRAND_SCENES.length, 7);
  assert.equal(BRAND_SCENES[0].startSec, 0);
  for (let i = 1; i < BRAND_SCENES.length; i++) {
    assert.equal(
      BRAND_SCENES[i].startSec,
      BRAND_SCENES[i - 1].endSec,
      `Discontinuity at scene ${BRAND_SCENES[i].id}`,
    );
  }
  assert.equal(BRAND_SCENES[BRAND_SCENES.length - 1].endSec, BRAND_FILM_DURATION_SEC);
});

test('narrative focuses heavily on Goal & Key Feature (>= 75%) and keeps Path ultra-concise (<= 15%)', () => {
  const split = computeBrandFilmFocusSplit();
  assert.equal(split.goalSec, 42);
  assert.equal(split.pathSec, 5);
  assert.equal(split.joinSec, 7);
  assert.ok(split.goalShare >= 0.75, `Expected goal share >= 75%, got ${split.goalShare}`);
  assert.ok(split.pathShare <= 0.15, `Expected path share <= 15%, got ${split.pathShare}`);
});

test('covers Maundy Thursday, Good Friday (with music silence window), and Easter Morning', () => {
  const thursday = BRAND_SCENES.find((s) => s.id === 'thursday');
  const friday = BRAND_SCENES.find((s) => s.id === 'friday');
  const easter = BRAND_SCENES.find((s) => s.id === 'easter');

  assert.ok(thursday && friday && easter);
  assert.ok(friday.musicSilenceWindow, 'Good Friday scene should drop music to pure ambience');
  assert.ok(
    friday.musicSilenceWindow.endSec - friday.musicSilenceWindow.startSec >= 2,
    'Music silence beat should last at least 2 seconds',
  );
  assert.equal(STUDIO_CLIP_SLOTS.length, 5);
  for (const slot of STUDIO_CLIP_SLOTS) {
    assert.ok(slot.flowPrompt.includes('No background music') || slot.flowPrompt.includes('no background music'));
  }
});

test('WebVTT subtitle export produces valid cues for all 7 scenes', () => {
  const vtt = generateBrandFilmWebVtt();
  assert.ok(vtt.startsWith('WEBVTT\n'));
  assert.ok(vtt.includes('00:00:00.900 --> 00:00:06.400'));
  assert.ok(vtt.includes('ostern-live.de'));
  assert.equal(formatVttTimestamp(52.8), '00:00:52.800');
});

test('scene lookup and timecode formatting handle bounds cleanly', () => {
  assert.equal(getBrandSceneAtTime(-1).scene.id, 'hook');
  assert.equal(getBrandSceneAtTime(10).scene.id, 'thursday');
  assert.equal(getBrandSceneAtTime(20).scene.id, 'friday');
  assert.equal(getBrandSceneAtTime(30).scene.id, 'easter');
  assert.equal(getBrandSceneAtTime(44).scene.id, 'path');
  assert.equal(getBrandSceneAtTime(54).scene.id, 'join');
  assert.equal(formatBrandTimecode(0), '00:00');
  assert.equal(formatBrandTimecode(54), '00:54');
});
