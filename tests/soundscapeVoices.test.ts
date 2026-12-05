import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EngineClock, SeededRng } from '../src/engine/clock';
import { CourtyardSoundscape } from '../src/game/soundscape';

function stubWebAudioContext() {
  const createGain = () => ({
    gain: { value: 1 },
    connect: vi.fn(),
    disconnect: vi.fn(),
  });
  const fakeCtx = {
    state: 'suspended',
    resume: vi.fn().mockRejectedValue(new Error('Autoplay blocked')),
    createGain,
    createMediaStreamDestination: () => ({ stream: { getAudioTracks: () => [] } }),
    createBuffer: () => ({}),
    createBufferSource: () => ({ buffer: null, connect: vi.fn(), start: vi.fn() }),
    destination: {},
  };

  vi.stubGlobal('AudioContext', vi.fn(() => fakeCtx));
  // Ensure THREE.AudioContext uses our stubbed context
  vi.spyOn(THREE.AudioContext, 'getContext').mockReturnValue(fakeCtx as unknown as AudioContext);
  return fakeCtx;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('CourtyardSoundscape voice URL resolution & error containment (Review M2)', () => {
  it('resolves relative voice file paths via resolveSceneAssetUrl and never rejects when audio/lipsync fails', async () => {
    stubWebAudioContext();
    const camera = new THREE.PerspectiveCamera();
    const clock = new EngineClock({ mode: 'fixed-step', fixedStepSec: 1 / 60 });
    const rng = new SeededRng(7);
    const soundscape = new CourtyardSoundscape(camera, clock, rng);

    const onSub = vi.fn();
    soundscape.setCallbacks(onSub, vi.fn());

    // Inject scene manifest & voices manifest with a relative voice path
    (soundscape as unknown as { sceneManifest: { id: string } }).sceneManifest = {
      id: 'hof-am-brunnen',
    };
    (soundscape as unknown as { initialized: boolean }).initialized = true;
    soundscape.manifest = {
      lines: {
        test_line: {
          speaker: 'NPC_Messenger',
          speakerLabel: 'Botin',
          zone: 'WaterTrough',
          text: 'Er lebt!',
          file: 'audio/voices/test_line.mp3',
          duration: 2.5,
        },
      },
    };

    const lipsyncSpy = vi
      .spyOn(soundscape.lipsyncCache, 'loadForAudioFile')
      .mockRejectedValue(new Error('Lipsync fetch failed'));

    const res = await soundscape.playVoiceLine('test_line');

    expect(lipsyncSpy).toHaveBeenCalledWith(
      'test_line',
      '/scenes/hof-am-brunnen/audio/voices/test_line.mp3',
    );
    expect(res.entry?.text).toBe('Er lebt!');
    // Subtitles still emitted even when AudioContext.resume() and lipsync failed
    expect(onSub).toHaveBeenCalledWith('Botin', 'Er lebt!');

    soundscape.dispose();
  });
});
