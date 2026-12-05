import test from 'node:test';
import assert from 'node:assert/strict';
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

test('chapters form a contiguous 0..64s timeline without gaps or overlaps', () => {
  assert.equal(PITCH_CHAPTERS.length, 6);
  assert.equal(PITCH_CHAPTERS[0].startSec, 0);
  for (let i = 1; i < PITCH_CHAPTERS.length; i++) {
    assert.equal(
      PITCH_CHAPTERS[i].startSec,
      PITCH_CHAPTERS[i - 1].endSec,
      `Gap or overlap at chapter ${PITCH_CHAPTERS[i].id}`,
    );
  }
  assert.equal(PITCH_CHAPTERS[PITCH_CHAPTERS.length - 1].endSec, VIDEO_DURATION_SEC);
});

test('narrative weighting strongly prioritizes the Goal (~75%) and keeps Path concise (<= 20%)', () => {
  const ratio = computeGoalVsPathRatio();
  assert.equal(ratio.goalSec, 48);
  assert.equal(ratio.pathSec, 9);
  assert.equal(ratio.joinSec, 7);
  assert.ok(ratio.goalShare >= 0.7, `Expected goal share >= 70%, got ${ratio.goalShare}`);
  assert.ok(ratio.pathShare <= 0.2, `Expected concise path share <= 20%, got ${ratio.pathShare}`);
});

test('getChapterAtTime handles boundaries, clamping, and end timestamp cleanly', () => {
  assert.equal(getChapterAtTime(-5).chapter.id, 'opening');
  assert.equal(getChapterAtTime(0).chapter.id, 'opening');
  assert.equal(getChapterAtTime(10).chapter.id, 'contrast');
  assert.equal(getChapterAtTime(24).chapter.id, 'experience');
  assert.equal(getChapterAtTime(37).chapter.id, 'vision');
  assert.equal(getChapterAtTime(48).chapter.id, 'path');
  assert.equal(getChapterAtTime(57).chapter.id, 'join');
  assert.equal(getChapterAtTime(64).chapter.id, 'join');
  assert.equal(getChapterAtTime(999).chapter.id, 'join');
});

test('formatTimecode renders MM:SS consistently across the full duration', () => {
  assert.equal(formatTimecode(0), '00:00');
  assert.equal(formatTimecode(9.9), '00:09');
  assert.equal(formatTimecode(48), '00:48');
  assert.equal(formatTimecode(64), '01:04');
  assert.equal(formatTimecode(120), '01:04');
});

test('voice cues resolve active subtitles and duck courtyard ambience during Maria & Jona dialogue', () => {
  assert.equal(VOICE_CUES.length, 3);
  assert.equal(getActiveSubtitle(1.0), null);
  assert.equal(getActiveSubtitle(5.0)?.cueId, 'well-chatter');
  assert.equal(getActiveSubtitle(14.0)?.speaker, 'Maria');
  assert.equal(getActiveSubtitle(21.0)?.speaker, 'Jona');
  assert.equal(getActiveSubtitle(30.0), null);

  const normalAmb = computeAmbientDuckMultiplier(6.0);
  const duckedAmb = computeAmbientDuckMultiplier(15.0);
  assert.ok(normalAmb > 0.95, `Expected full ambience at 6s, got ${normalAmb}`);
  assert.ok(duckedAmb <= 0.5, `Expected ducked ambience at 15s, got ${duckedAmb}`);
});

test('speech energy is zero when silent and bounded in (0, 1] during active speech', () => {
  assert.equal(computeDeterministicSpeechEnergy(0.5), 0);
  const speaking = computeDeterministicSpeechEnergy(15.0);
  assert.ok(speaking > 0 && speaking <= 1, `Unexpected speech energy ${speaking}`);
});

test('contributor role filter returns all 6 roles or exact category subsets', () => {
  assert.equal(filterContributorRoles('all').length, 6);
  assert.equal(filterContributorRoles('audio-text').length, 2);
  assert.equal(filterContributorRoles('3d-art').length, 1);
  assert.equal(filterContributorRoles('tech').length, 2);
  assert.equal(filterContributorRoles('community').length, 1);
});
