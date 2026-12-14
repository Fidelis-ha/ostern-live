import { describe, expect, it } from 'vitest';
import {
  PITCH_CHAPTERS,
  VIDEO_DURATION_SEC,
  VOICE_CUES,
  computeAmbientDuckMultiplier,
  computeDeterministicSpeechEnergy,
  computeGoalVsPathRatio,
  filterContributorRoles,
  formatTimecode,
  getActiveSubtitle,
  getChapterAtTime,
} from './timeline';

describe('pitch video timeline', () => {
  it('forms a contiguous 0..64s timeline without gaps or overlaps', () => {
    expect(PITCH_CHAPTERS).toHaveLength(6);
    expect(PITCH_CHAPTERS[0].startSec).toBe(0);
    for (let i = 1; i < PITCH_CHAPTERS.length; i++) {
      expect(PITCH_CHAPTERS[i].startSec).toBe(PITCH_CHAPTERS[i - 1].endSec);
    }
    expect(PITCH_CHAPTERS[PITCH_CHAPTERS.length - 1].endSec).toBe(VIDEO_DURATION_SEC);
  });

  it('strongly prioritizes the Goal (~75%) and keeps Path concise (<= 20%)', () => {
    const ratio = computeGoalVsPathRatio();
    expect(ratio.goalSec).toBe(48);
    expect(ratio.pathSec).toBe(9);
    expect(ratio.joinSec).toBe(7);
    expect(ratio.goalShare).toBeGreaterThanOrEqual(0.7);
    expect(ratio.pathShare).toBeLessThanOrEqual(0.2);
  });

  it('handles boundaries, clamping, and end timestamp cleanly', () => {
    expect(getChapterAtTime(-5).chapter.id).toBe('opening');
    expect(getChapterAtTime(0).chapter.id).toBe('opening');
    expect(getChapterAtTime(10).chapter.id).toBe('contrast');
    expect(getChapterAtTime(24).chapter.id).toBe('experience');
    expect(getChapterAtTime(37).chapter.id).toBe('vision');
    expect(getChapterAtTime(48).chapter.id).toBe('path');
    expect(getChapterAtTime(57).chapter.id).toBe('join');
    expect(getChapterAtTime(64).chapter.id).toBe('join');
    expect(getChapterAtTime(999).chapter.id).toBe('join');
  });

  it('renders MM:SS consistently across the full duration', () => {
    expect(formatTimecode(0)).toBe('00:00');
    expect(formatTimecode(9.9)).toBe('00:09');
    expect(formatTimecode(48)).toBe('00:48');
    expect(formatTimecode(64)).toBe('01:04');
    expect(formatTimecode(120)).toBe('01:04');
  });

  it('resolves active subtitles and ducks courtyard ambience during Maria & Jona dialogue', () => {
    expect(VOICE_CUES).toHaveLength(3);
    expect(getActiveSubtitle(1.0)).toBeNull();
    expect(getActiveSubtitle(5.0)?.cueId).toBe('well-chatter');
    expect(getActiveSubtitle(14.0)?.speaker).toBe('Maria');
    expect(getActiveSubtitle(21.0)?.speaker).toBe('Jona');
    expect(getActiveSubtitle(30.0)).toBeNull();

    expect(computeAmbientDuckMultiplier(6.0)).toBeGreaterThan(0.95);
    expect(computeAmbientDuckMultiplier(15.0)).toBeLessThanOrEqual(0.5);
  });

  it('keeps speech energy zero when silent and bounded in (0, 1] during active speech', () => {
    expect(computeDeterministicSpeechEnergy(0.5)).toBe(0);
    const speaking = computeDeterministicSpeechEnergy(15.0);
    expect(speaking).toBeGreaterThan(0);
    expect(speaking).toBeLessThanOrEqual(1);
  });

  it('filters contributor roles by category cleanly', () => {
    expect(filterContributorRoles('all')).toHaveLength(6);
    expect(filterContributorRoles('audio-text')).toHaveLength(2);
    expect(filterContributorRoles('3d-art')).toHaveLength(1);
    expect(filterContributorRoles('tech')).toHaveLength(2);
    expect(filterContributorRoles('community')).toHaveLength(1);
  });
});
