import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EngineClock, SeededRng } from '../src/engine/clock';
import { parseSceneManifest } from '../src/engine/sceneManifest';
import { DialogRuntime } from '../src/game/dialogRuntime';
import { InteractionController } from '../src/game/interaction';
import { NpcBehaviorSystem } from '../src/game/npcBehavior';
import { CourtyardSoundscape } from '../src/game/soundscape';
import type { NpcConfig } from '../src/types';
import { resolvePitchAudioFromManifest } from '../src/video/timeline';

function stubWebAudioContext() {
  const createGain = () => ({
    gain: { value: 1, setTargetAtTime: vi.fn() },
    connect: vi.fn(),
    disconnect: vi.fn(),
  });
  const fakeCtx = {
    state: 'running',
    currentTime: 0,
    resume: vi.fn().mockResolvedValue(undefined),
    createGain,
    createMediaStreamDestination: () => ({
      disconnect: vi.fn(),
      stream: { getAudioTracks: () => [] },
    }),
    createBuffer: () => ({}),
    createBufferSource: () => ({ buffer: null, connect: vi.fn(), start: vi.fn(), stop: vi.fn() }),
    createPanner: () => ({
      connect: vi.fn(),
      disconnect: vi.fn(),
      positionX: { value: 0, setValueAtTime: vi.fn() },
      positionY: { value: 0, setValueAtTime: vi.fn() },
      positionZ: { value: 0, setValueAtTime: vi.fn() },
      orientationX: { value: 0, setValueAtTime: vi.fn() },
      orientationY: { value: 0, setValueAtTime: vi.fn() },
      orientationZ: { value: 0, setValueAtTime: vi.fn() },
      panningModel: 'HRTF',
      distanceModel: 'inverse',
      refDistance: 1,
      rolloffFactor: 1,
      maxDistance: 10000,
    }),
    destination: {},
  };

  vi.stubGlobal('AudioContext', vi.fn(() => fakeCtx));
  vi.spyOn(THREE.AudioContext, 'getContext').mockReturnValue(fakeCtx as unknown as AudioContext);
  return fakeCtx;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Review Medium & Low Fixes (M1, M2, M4, M5, N1, N2)', () => {
  it('M1: passerby actually enters and holds pause_chat at waypoints instead of immediately overwriting to walk_loop', () => {
    const clock = new EngineClock({ mode: 'fixed-step', fixedStepSec: 0.1 });
    const rng = new SeededRng(0x4242).fork('passerby-pause-chat');
    const system = new NpcBehaviorSystem(clock, rng);

    const passerby = new THREE.Group();
    passerby.name = 'NPC_Passerby_1';
    passerby.position.set(-4.2, 0, 1.5);
    system.bindActors(new Map([['NPC_Passerby_1', passerby]]));

    const playerPos = new THREE.Vector3(6, 1.62, 6);
    let pauseChatFrames = 0;

    for (let i = 0; i < 400; i++) {
      clock.step(0.1);
      system.update({
        playerPos,
        activeDialogueNpcId: null,
        activeDialogueZone: null,
        isDemoRunning: false,
      });
      const dir = system.getDirective('NPC_Passerby_1')!;
      if (dir.state === 'pause_chat') {
        pauseChatFrames += 1;
        expect(dir.isMoving).toBe(false);
      }
    }

    expect(pauseChatFrames).toBeGreaterThanOrEqual(10);
  });

  it('M2: CourtyardSoundscape.dispose() removes AudioListener from camera, disconnects buses, and clears caches', () => {
    stubWebAudioContext();
    const camera = new THREE.PerspectiveCamera();
    const clock = new EngineClock({ mode: 'fixed-step', fixedStepSec: 1 / 60 });
    const rng = new SeededRng(11);
    const soundscape = new CourtyardSoundscape(camera, clock, rng);

    expect(camera.children).toContain(soundscape.listener);
    const internals = soundscape as unknown as {
      masterBus: { disconnect: ReturnType<typeof vi.fn> };
      buses: {
        ambient: { disconnect: ReturnType<typeof vi.fn> };
        zones: { disconnect: ReturnType<typeof vi.fn> };
        dialog: { disconnect: ReturnType<typeof vi.fn> };
        ui: { disconnect: ReturnType<typeof vi.fn> };
      };
      bufferCache: Map<string, AudioBuffer>;
    };
    internals.bufferCache.set('/fake.mp3', {} as AudioBuffer);

    soundscape.dispose();

    expect(camera.children).not.toContain(soundscape.listener);
    expect(internals.masterBus.disconnect).toHaveBeenCalled();
    expect(internals.buses.ambient.disconnect).toHaveBeenCalled();
    expect(internals.buses.zones.disconnect).toHaveBeenCalled();
    expect(internals.buses.dialog.disconnect).toHaveBeenCalled();
    expect(internals.buses.ui.disconnect).toHaveBeenCalled();
    expect(internals.bufferCache.size).toBe(0);
  });

  it('M4: CourtyardSoundscape drops stale async playVoiceLine completions superseded by stopAllZoneVoices()', async () => {
    stubWebAudioContext();
    const camera = new THREE.PerspectiveCamera();
    const clock = new EngineClock({ mode: 'fixed-step', fixedStepSec: 1 / 60 });
    const rng = new SeededRng(17);
    const soundscape = new CourtyardSoundscape(camera, clock, rng);

    (soundscape as unknown as { sceneManifest: { id: string } }).sceneManifest = {
      id: 'hof-am-brunnen',
    };
    (soundscape as unknown as { initialized: boolean }).initialized = true;
    soundscape.manifest = {
      lines: {
        line_slow: {
          speaker: 'NPC_Messenger',
          speakerLabel: 'Botin',
          zone: 'WaterTrough',
          text: 'Langsam geladene Zeile',
          file: 'audio/voices/line_slow.mp3',
          duration: 3.0,
        },
      },
    };

    let resolveLipsync!: () => void;
    const lipsyncDeferred = new Promise<void>((res) => {
      resolveLipsync = res;
    });
    vi.spyOn(soundscape.lipsyncCache, 'loadForAudioFile').mockReturnValue(
      lipsyncDeferred.then(() => null),
    );

    const loadBufferSpy = vi
      .spyOn(soundscape as unknown as { loadBuffer: (url: string) => Promise<AudioBuffer | null> }, 'loadBuffer')
      .mockResolvedValue({ duration: 3.0 } as AudioBuffer);

    const playPromise = soundscape.playVoiceLine('line_slow');
    // Immediately cancel before lipsync resolves
    soundscape.stopAllZoneVoices();
    resolveLipsync();

    await playPromise;
    expect(loadBufferSpy).not.toHaveBeenCalled();

    soundscape.dispose();
  });

  it('M4 & N1: InteractionController distinguishes closeDialogue(false) vs closeDialogue(true) and drops stale async lines', async () => {
    const clock = new EngineClock({ mode: 'fixed-step', fixedStepSec: 0.1 });
    const stopAllZoneVoices = vi.fn();

    let resolvePlay!: (val: { entry: null; durationSec: number }) => void;
    const playVoiceLine = vi.fn(
      () =>
        new Promise<{ entry: null; durationSec: number }>((res) => {
          resolvePlay = res;
        }),
    );

    const fakeSoundscape = {
      playVoiceLine,
      stopAllZoneVoices,
      setInterviewMode: vi.fn(),
      manifest: {
        lines: {
          messenger_react: {
            text: 'Du musst mir glauben!',
            speaker: 'NPC_Messenger',
            file: 'messenger_react.mp3',
          },
        },
      },
    } as unknown as CourtyardSoundscape;

    const npc: NpcConfig = {
      id: 'NPC_Messenger',
      name: 'Maria (Botin)',
      role: 'Botin am Wassertrog',
      nodeName: 'NPC_Messenger',
      zone: 'WaterTrough',
      position: new THREE.Vector3(1.1, 0, 4.0),
      initialReactionVoiceId: 'messenger_react',
      choices: [
        {
          id: 'ask_tomb',
          label: 'Was ist passiert?',
          npcReplyVoiceId: 'messenger_react',
        },
      ],
    };

    const dialogRuntime = new DialogRuntime();
    const onDirective = vi.fn();
    const controller = new InteractionController(
      fakeSoundscape,
      dialogRuntime,
      clock,
      vi.fn(),
      onDirective,
    );

    // Open a dialogue (starts async voice line)
    controller.openInterview(npc);
    expect(playVoiceLine).toHaveBeenCalledTimes(1);

    // Explicit close (keepCurrentVoiceFading = false) MUST call stopAllZoneVoices
    controller.closeDialogue(false);
    expect(stopAllZoneVoices).toHaveBeenCalledTimes(1);
    expect(onDirective).toHaveBeenLastCalledWith(null);

    // Resolving the old async playVoiceLine after close must NOT leave stale state
    resolvePlay({ entry: null, durationSec: 4.0 });
    await Promise.resolve();
    expect(controller.activeDialogue).toBeNull();

    // Open again and walk away (keepCurrentVoiceFading = true) MUST NOT hard-stop voice
    stopAllZoneVoices.mockClear();
    controller.openInterview(npc);
    controller.closeDialogue(true);
    expect(stopAllZoneVoices).not.toHaveBeenCalled();
  });

  it('N2: parseSceneManifest validates characters[].lodAssets and rejects path traversal', () => {
    const validRaw = {
      id: 'test-scene',
      title: 'Test',
      timeOfDay: '08:14',
      location: 'Jerusalem',
      environment: {
        tiers: { low: 'env_low.glb', medium: 'env_med.glb', high: 'env_high.glb' },
        hdri: '../../shared/hdri/morning_sky.hdr',
        sun: { direction: [0, -1, 0], intensity: 3, color: '#ffffff' },
      },
      characters: [
        {
          id: 'NPC_Messenger',
          asset: 'chars/messenger.glb',
          lodAssets: {
            lod0: 'chars/messenger_lod0.glb',
            lod1: 'chars/messenger_lod1.glb',
            lod2: 'chars/messenger_lod2.glb',
          },
          spawn: 'POI_Messenger',
          defaultClip: 'Idle',
          role: 'hero',
        },
      ],
      zones: [],
      audio: { voices: 'audio/voices/voices_manifest.json' },
      player: { spawn: 'SPAWN_Player', eyeHeight: 1.62 },
    };

    const parsed = parseSceneManifest(validRaw);
    expect(parsed.characters[0].lodAssets?.lod0).toBe('chars/messenger_lod0.glb');

    const unsafeRaw = {
      ...validRaw,
      characters: [
        {
          ...validRaw.characters[0],
          lodAssets: {
            lod0: '../../../etc/passwd',
          },
        },
      ],
    };
    expect(() => parseSceneManifest(unsafeRaw)).toThrow(/traverses above allowed root/i);
  });

  it('M5: resolvePitchAudioFromManifest resolves both legacy and upgraded audio paths from SceneManifest', () => {
    const legacy = resolvePitchAudioFromManifest({
      id: 'hof-am-brunnen',
      audio: { voices: 'legacy/audio/voices/voices_manifest.json' },
    });
    expect(legacy.voiceCues[0].audioUrl).toBe(
      '/scenes/hof-am-brunnen/legacy/audio/voices/well_overhear_1.mp3',
    );
    expect(legacy.ambientTracks[0].audioUrl).toBe(
      '/scenes/hof-am-brunnen/legacy/audio/ambient/courtyard_murmur.mp3',
    );

    const upgraded = resolvePitchAudioFromManifest({
      id: 'hof-am-brunnen',
      audio: {
        voices: 'audio/voices/voices_manifest.json',
        ambient: 'audio/ambient/ambient_manifest.json',
      },
    });
    expect(upgraded.voiceCues[0].audioUrl).toBe(
      '/scenes/hof-am-brunnen/audio/voices/well_overhear_1.mp3',
    );
    expect(upgraded.ambientTracks[0].audioUrl).toBe(
      '/scenes/hof-am-brunnen/audio/ambient/courtyard_murmur.mp3',
    );
  });
});
