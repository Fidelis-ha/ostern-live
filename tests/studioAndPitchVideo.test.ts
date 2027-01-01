import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isValidStudioSlot, getStudioPaths } from '../server/studioService';
import { resolveInitialView } from '../src/ui/RootApp';
import {
  BRAND_FILM_DURATION_SEC,
  BRAND_SCENES,
  STUDIO_CLIP_SLOTS,
  clampBrandTime,
  computeBrandFilmFocusSplit,
  formatBrandTimecode,
  formatVttTimestamp,
  generateBrandFilmWebVtt,
  getBrandSceneAtTime,
} from '../src/studio/brandFilm';
import {
  CONTRIBUTOR_ROLES,
  PITCH_CHAPTERS,
  VIDEO_DURATION_SEC,
  clamp01,
  clampTime,
  computeAmbientDuckMultiplier,
  computeDeterministicSpeechEnergy,
  computeGoalVsPathRatio,
  easeInOutCubic,
  easeOutCubic,
  easeOutExpo,
  filterContributorRoles,
  formatTimecode,
  getActiveSubtitle,
  getChapterAtTime,
  segmentProgress,
} from '../src/video/timeline';

describe('Brand film storyboard & WebVTT (src/studio/brandFilm.ts)', () => {
  it('defines 7 contiguous scenes spanning exactly 0..54 s with 5 clip slots', () => {
    expect(BRAND_SCENES).toHaveLength(7);
    expect(STUDIO_CLIP_SLOTS).toHaveLength(5);
    expect(BRAND_SCENES[0].startSec).toBe(0);
    expect(BRAND_SCENES[BRAND_SCENES.length - 1].endSec).toBe(BRAND_FILM_DURATION_SEC);

    for (let i = 1; i < BRAND_SCENES.length; i++) {
      expect(BRAND_SCENES[i].startSec).toBe(BRAND_SCENES[i - 1].endSec);
    }
  });

  it('allocates the majority of runtime to goal/vision (> 70%)', () => {
    const split = computeBrandFilmFocusSplit();
    expect(split.goalSec + split.pathSec + split.joinSec).toBe(BRAND_FILM_DURATION_SEC);
    expect(split.goalShare).toBeGreaterThan(0.7);
    expect(split.pathSec).toBe(5);
    expect(split.joinSec).toBe(7);
  });

  it('resolves scenes, clamps non-finite times, and formats timecodes & WebVTT', () => {
    expect(clampBrandTime(Number.NaN)).toBe(0);
    expect(clampBrandTime(999)).toBe(BRAND_FILM_DURATION_SEC);
    expect(formatBrandTimecode(54)).toBe('00:54');
    expect(formatVttTimestamp(18.8)).toBe('00:00:18.800');

    expect(getBrandSceneAtTime(0).scene.id).toBe('hook');
    expect(getBrandSceneAtTime(19).scene.id).toBe('friday');
    expect(getBrandSceneAtTime(54).scene.id).toBe('join');

    const vtt = generateBrandFilmWebVtt();
    expect(vtt.startsWith('WEBVTT')).toBe(true);
    expect(vtt).toContain('00:00:00.900 --> 00:00:06.400');
    expect(vtt).toContain('ostern-live.de');
  });
});

describe('64s documentary pitch timeline (src/video/timeline.ts)', () => {
  it('defines 6 contiguous chapters spanning 0..64 s with >= 75% goal focus', () => {
    expect(PITCH_CHAPTERS).toHaveLength(6);
    expect(PITCH_CHAPTERS[0].startSec).toBe(0);
    expect(PITCH_CHAPTERS[PITCH_CHAPTERS.length - 1].endSec).toBe(VIDEO_DURATION_SEC);

    for (let i = 1; i < PITCH_CHAPTERS.length; i++) {
      expect(PITCH_CHAPTERS[i].startSec).toBe(PITCH_CHAPTERS[i - 1].endSec);
    }

    const ratio = computeGoalVsPathRatio();
    expect(ratio.goalSec + ratio.pathSec + ratio.joinSec).toBe(VIDEO_DURATION_SEC);
    expect(ratio.goalShare).toBeGreaterThanOrEqual(0.75);
  });

  it('ducks ambient audio during Maria & Jona cues and computes deterministic speech energy', () => {
    const duringSilence = computeAmbientDuckMultiplier(30);
    const duringMaria = computeAmbientDuckMultiplier(14);
    expect(duringSilence).toBeCloseTo(1, 2);
    expect(duringMaria).toBeLessThan(0.5);

    const active = getActiveSubtitle(14);
    expect(active?.speaker).toBe('Maria');
    expect(getActiveSubtitle(40)).toBeNull();

    const e1 = computeDeterministicSpeechEnergy(14.5);
    const e2 = computeDeterministicSpeechEnergy(14.5);
    expect(e1).toBe(e2);
    expect(e1).toBeGreaterThan(0);
    expect(computeDeterministicSpeechEnergy(40)).toBe(0);
  });

  it('handles easing, time clamping, chapter lookup, and role filtering cleanly', () => {
    expect(clamp01(-5)).toBe(0);
    expect(clamp01(Number.POSITIVE_INFINITY)).toBe(0);
    expect(clampTime(100)).toBe(VIDEO_DURATION_SEC);
    expect(formatTimecode(64)).toBe('01:04');
    expect(segmentProgress(15, 10, 20)).toBeCloseTo(0.5, 5);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 5);
    expect(easeOutExpo(1)).toBe(1);

    expect(getChapterAtTime(12).chapter.id).toBe('contrast');
    expect(getChapterAtTime(64).chapter.id).toBe('join');

    expect(filterContributorRoles('all')).toHaveLength(CONTRIBUTOR_ROLES.length);
    const techRoles = filterContributorRoles('tech');
    expect(techRoles.length).toBeGreaterThan(0);
    expect(techRoles.every((r) => r.category === 'tech')).toBe(true);
  });
});

describe('Studio service slot validation & path layout (server/studioService.ts)', () => {
  it('validates allowed upload slot IDs strictly and rejects traversal/unknown slots', () => {
    expect(isValidStudioSlot('clip1')).toBe(true);
    expect(isValidStudioSlot('clip5')).toBe(true);
    expect(isValidStudioSlot('voiceover')).toBe(true);
    expect(isValidStudioSlot('music')).toBe(true);

    expect(isValidStudioSlot('clip0')).toBe(false);
    expect(isValidStudioSlot('clip6')).toBe(false);
    expect(isValidStudioSlot('../etc/passwd')).toBe(false);
    expect(isValidStudioSlot('')).toBe(false);
  });

  it('builds deterministic server paths under a given rootDir', () => {
    const root = path.join('tmp', 'ostern-test-root');
    const paths = getStudioPaths(root);
    expect(paths.outputMp4Path).toBe(path.join(root, 'public', 'video', 'ostern-live-projektvorstellung.mp4'));
    expect(paths.outputVttPath).toBe(path.join(root, 'public', 'video', 'ostern-live-projektvorstellung.vtt'));
    expect(paths.uploadsDir).toBe(path.join(root, 'studio-media', 'uploads'));
  });
});

describe('RootApp initial view routing (src/ui/RootApp.tsx)', () => {
  it('opens the 3D Story-Cam directly at `/` and routes showcase/render modes via query params', () => {
    expect(resolveInitialView('')).toBe('story-cam');
    expect(resolveInitialView('?scene=hof-am-brunnen')).toBe('story-cam');
    expect(resolveInitialView('?view=story-cam')).toBe('story-cam');
    expect(resolveInitialView('?view=film')).toBe('showcase');
    expect(resolveInitialView('?view=showcase')).toBe('showcase');
    expect(resolveInitialView('?renderPitch=1')).toBe('render-pitch');
  });
});
