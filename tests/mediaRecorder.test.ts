import { afterEach, describe, expect, it, vi } from 'vitest';
import { pickSupportedVideoMime } from '../src/media/storyRecorder';

function stubMediaRecorderSupport(supported: string[] | null) {
  const isTypeSupported = vi.fn((mime: string) => supported?.includes(mime) ?? false);
  vi.stubGlobal('MediaRecorder', { isTypeSupported });
  return isTypeSupported;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('pickSupportedVideoMime (Bibel §10 recording)', () => {
  it('prefers MP4 H.264/AAC when the browser reports support', () => {
    stubMediaRecorderSupport([
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4',
      'video/webm',
    ]);
    expect(pickSupportedVideoMime()).toBe('video/mp4;codecs=avc1.42E01E,mp4a.40.2');
  });

  it('selects the first supported WebM candidate in priority order', () => {
    const isTypeSupported = stubMediaRecorderSupport([
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ]);
    expect(pickSupportedVideoMime()).toBe('video/webm;codecs=vp8,opus');
    expect(isTypeSupported.mock.calls.map(([mime]) => mime)).toEqual([
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4;codecs=avc1,mp4a',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
    ]);
  });

  it('returns null when no candidate is reported as supported (Review N3)', () => {
    stubMediaRecorderSupport([]);
    expect(pickSupportedVideoMime()).toBeNull();
  });

  it('returns null when MediaRecorder or isTypeSupported is unavailable (Review N3)', () => {
    vi.stubGlobal('MediaRecorder', undefined);
    expect(pickSupportedVideoMime()).toBeNull();

    vi.stubGlobal('MediaRecorder', {});
    expect(pickSupportedVideoMime()).toBeNull();
  });
});
