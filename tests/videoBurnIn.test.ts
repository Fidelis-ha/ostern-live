import { afterEach, describe, expect, it, vi } from 'vitest';
import { burnOverlaysIntoVideo } from '../src/media/videoBurnIn';
import type { RawRecordingResult } from '../src/media/storyRecorder';

function makeRawRecording(): RawRecordingResult {
  return {
    blob: new Blob(['dummy'], { type: 'video/webm' }),
    mimeType: 'video/webm',
    durationSec: 2,
    subtitleCues: [],
    thumbnailDataUrl: 'data:image/jpeg;base64,AA==',
    replaySeed: 1,
    replaySamples: [],
  };
}

function setupFakeDom(options?: {
  videoBehavior?: 'hang' | 'abort' | 'error' | 'recorder-throw';
}) {
  const revokeSpy = vi.fn();
  const trackStopSpy = vi.fn();
  const fakeVideo: Record<string, unknown> = {
    playsInline: false,
    muted: false,
    paused: false,
    ended: false,
    currentTime: 0,
    pause: vi.fn(),
    removeAttribute: vi.fn(),
    load: vi.fn(),
    play: vi.fn().mockResolvedValue(undefined),
  };

  Object.defineProperty(fakeVideo, 'src', {
    set() {
      if (options?.videoBehavior === 'abort') {
        queueMicrotask(() => (fakeVideo.onabort as (() => void) | null)?.());
      } else if (options?.videoBehavior === 'error') {
        queueMicrotask(() => (fakeVideo.onerror as (() => void) | null)?.());
      } else if (options?.videoBehavior === 'recorder-throw') {
        queueMicrotask(() => (fakeVideo.onloadedmetadata as (() => void) | null)?.());
      }
      // 'hang': never fires any event
    },
  });

  const fakeCanvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => ({
      drawImage: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      measureText: vi.fn(() => ({ width: 50 })),
      beginPath: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      fillText: vi.fn(),
    })),
    captureStream: vi.fn(() => ({
      getTracks: () => [{ stop: trackStopSpy }],
      addTrack: vi.fn(),
    })),
  };

  vi.stubGlobal('document', {
    createElement: vi.fn((tag: string) => (tag === 'canvas' ? fakeCanvas : fakeVideo)),
  });
  vi.stubGlobal('URL', {
    createObjectURL: vi.fn(() => 'blob:fake-url'),
    revokeObjectURL: revokeSpy,
  });
  vi.stubGlobal('requestAnimationFrame', vi.fn(() => 123));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());

  return { revokeSpy, trackStopSpy, fakeVideo, fakeCanvas };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('burnOverlaysIntoVideo failure & timeout hardening (Review M1 & N3)', () => {
  it('rejects cleanly when MediaRecorder reports no supported MIME type (Review N3)', async () => {
    setupFakeDom();
    vi.stubGlobal('MediaRecorder', {
      isTypeSupported: () => false,
    });

    await expect(
      burnOverlaysIntoVideo({
        raw: makeRawRecording(),
        overlays: [],
        startSec: 0,
        endSec: 2,
        keepOriginalAudio: false,
        burnInSubtitles: false,
      }),
    ).rejects.toThrow(/Videoformat/i);
  });

  it('rejects on loadedmetadata timeout instead of hanging forever and revokes URL (Review M1)', async () => {
    vi.useFakeTimers();
    const { revokeSpy } = setupFakeDom({ videoBehavior: 'hang' });
    class FakeMediaRecorder {
      static isTypeSupported = () => true;
    }
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder);

    const promise = burnOverlaysIntoVideo({
      raw: makeRawRecording(),
      overlays: [],
      startSec: 0,
      endSec: 2,
      keepOriginalAudio: false,
      burnInSubtitles: false,
      timeoutMs: 250,
    });

    const assertion = expect(promise).rejects.toThrow(/Zeitüberschreitung/i);
    await vi.advanceTimersByTimeAsync(300);
    await assertion;
    expect(revokeSpy).toHaveBeenCalledWith('blob:fake-url');
  });

  it('rejects on video abort event and cleans up resources (Review M1)', async () => {
    const { revokeSpy } = setupFakeDom({ videoBehavior: 'abort' });
    class FakeMediaRecorder {
      static isTypeSupported = () => true;
    }
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder);

    await expect(
      burnOverlaysIntoVideo({
        raw: makeRawRecording(),
        overlays: [],
        startSec: 0,
        endSec: 2,
        keepOriginalAudio: false,
        burnInSubtitles: false,
      }),
    ).rejects.toThrow(/abgebrochen/i);
    expect(revokeSpy).toHaveBeenCalledWith('blob:fake-url');
  });

  it('catches synchronous MediaRecorder constructor errors inside onloadedmetadata and stops tracks (Review M1)', async () => {
    const { revokeSpy, trackStopSpy } = setupFakeDom({ videoBehavior: 'recorder-throw' });
    class ThrowingMediaRecorder {
      static isTypeSupported = () => true;
      constructor() {
        throw new Error('Codec unsupported at runtime');
      }
    }
    vi.stubGlobal('MediaRecorder', ThrowingMediaRecorder);

    await expect(
      burnOverlaysIntoVideo({
        raw: makeRawRecording(),
        overlays: [],
        startSec: 0,
        endSec: 2,
        keepOriginalAudio: false,
        burnInSubtitles: false,
      }),
    ).rejects.toThrow(/Codec unsupported at runtime/);
    expect(trackStopSpy).toHaveBeenCalledTimes(1);
    expect(revokeSpy).toHaveBeenCalledWith('blob:fake-url');
  });
});
