import { afterEach, describe, expect, it, vi } from 'vitest';
import { exportStoryForWhatsApp } from '../src/media/storyStore';
import type { SavedStoryRecord } from '../src/types';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('exportStoryForWhatsApp share fallback (Review M3)', () => {
  it('falls back cleanly to download when navigator.canShare throws', async () => {
    const clickSpy = vi.fn();
    const removeSpy = vi.fn();
    const appendSpy = vi.fn();
    const fakeAnchor = {
      href: '',
      download: '',
      click: clickSpy,
      remove: removeSpy,
    };

    vi.stubGlobal('navigator', {
      share: vi.fn(),
      canShare: vi.fn(() => {
        throw new TypeError('NotAllowedError in restricted context');
      }),
    });
    vi.stubGlobal('document', {
      createElement: vi.fn(() => fakeAnchor),
      body: { appendChild: appendSpy },
    });
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:download-url'),
      revokeObjectURL: vi.fn(),
    });

    const story: SavedStoryRecord = {
      id: 'story-test',
      title: 'Test Story',
      createdAt: 1764720000000,
      durationSec: 5,
      mimeType: 'video/mp4',
      blob: new Blob(['video-bytes'], { type: 'video/mp4' }),
    };

    await expect(exportStoryForWhatsApp(story)).resolves.toBeUndefined();
    expect(appendSpy).toHaveBeenCalledWith(fakeAnchor);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(removeSpy).toHaveBeenCalledTimes(1);
    expect(fakeAnchor.download).toMatch(/\.mp4$/);
  });
});
