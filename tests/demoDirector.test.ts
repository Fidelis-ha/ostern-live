import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { EngineClock } from '../src/engine/clock';
import { DEFAULT_DEMO_TIMELINE, DemoDirector } from '../src/game/demoDirector';
import type { CourtyardSoundscape } from '../src/game/soundscape';

function makeDirector() {
  const camera = new THREE.PerspectiveCamera(60, 9 / 16, 0.1, 260);
  const soundscape = {
    setDemoMode: vi.fn(),
    playVoiceLine: vi.fn().mockResolvedValue(null),
  } as unknown as CourtyardSoundscape;
  const clock = new EngineClock({ mode: 'fixed-step', fixedStepSec: 1 / 30 });
  const onComplete = vi.fn();

  return {
    director: new DemoDirector(camera, soundscape, clock, onComplete),
    camera,
    soundscape,
    clock,
    onComplete,
  };
}

describe('DemoDirector deterministic 22-second M5 timeline', () => {
  it('matches public/scenes/hof-am-brunnen/demo_timeline.json with zero voice overlap', () => {
    const timelinePath = path.resolve(
      process.cwd(),
      'public/scenes/hof-am-brunnen/demo_timeline.json',
    );
    const json = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));
    expect(json.durationSec).toBe(22.0);
    expect(json.voices).toHaveLength(3);

    // Verify voices never overlap and finish before 22.0 s
    for (let i = 0; i < json.voices.length; i++) {
      const cur = json.voices[i];
      expect(cur.startSec + cur.durationSec).toBeLessThan(json.durationSec);
      if (i + 1 < json.voices.length) {
        expect(cur.startSec + cur.durationSec).toBeLessThan(json.voices[i + 1].startSec);
      }
    }
    expect(json.voices.map((v: { id: string }) => v.id)).toEqual(
      DEFAULT_DEMO_TIMELINE.voices.map((v) => v.id),
    );
  });

  it('starts and ends on the authored M2/M3 courtyard camera keyframes', () => {
    const { director } = makeDirector();

    const first = director.evaluateAt(0);
    expect(first.camPos.x).toBeCloseTo(-0.35, 4);
    expect(first.camPos.y).toBeCloseTo(1.62, 4);
    expect(first.fov).toBe(60);
    expect(first.stickerTop).toBeNull();
    expect(first.endCardText).toBeNull();
    expect(first.subtitle).toBeNull();

    const end = director.evaluateAt(director.durationSec);
    expect(end.camPos.y).toBeCloseTo(1.62, 1);
    expect(end.fov).toBeCloseTo(55, 4);
    expect(end.stickerTop).toBeNull();
    expect(end.endCardText).toContain('ostern-live.de');
    expect(end.subtitle).toBeNull();
    expect(end.messengerLookAtCam).toBe(0);
    expect(end.listenerLookAtCam).toBe(0);
  });

  it('binds cleanly to real GLB CAM_Demo_* and POI_* scene markers', () => {
    const { director } = makeDirector();
    const cams = new Map<string, THREE.Object3D>();
    const pois = new Map<string, THREE.Object3D>();

    const camWell = new THREE.Object3D();
    camWell.position.set(1.25, 1.62, -2.0);
    cams.set('CAM_Demo_Well', camWell);

    const poiMessenger = new THREE.Object3D();
    poiMessenger.position.set(0.5, 0, 1.5);
    pois.set('POI_Messenger', poiMessenger);

    director.bindSceneMarkers({ cams, pois });
    const atWell = director.evaluateAt(4.0);
    expect(atWell.camPos.x).toBeCloseTo(1.25, 3);
    expect(atWell.camPos.z).toBeCloseTo(-2.0, 3);
  });

  it('is a pure function of demo time (identical output for identical t)', () => {
    const { director } = makeDirector();
    expect(director.evaluateAt(11.3)).toEqual(director.evaluateAt(11.3));
    expect(director.evaluateAt(19.75)).toEqual(director.evaluateAt(19.75));
  });

  it('toggles stickers, end card, subtitles and activeCue only inside their exact windows', () => {
    const { director } = makeDirector();

    expect(director.evaluateAt(0.39).stickerTop).toBeNull();
    expect(director.evaluateAt(0.4).stickerTop).toContain('08:14 Uhr');
    expect(director.evaluateAt(6.61).stickerTop).toBeNull();
    expect(director.evaluateAt(9.0).stickerTop).toBe('Alle machen einfach weiter…');
    expect(director.evaluateAt(14.1).stickerTop).toBeNull();

    expect(director.evaluateAt(0.49).subtitle).toBeNull();
    const wellCue = director.evaluateAt(1.0);
    expect(wellCue.subtitle?.speaker).toBe('Nachbarin am Brunnen');
    expect(wellCue.activeCue?.audioId).toBe('well1_overhear_01');
    expect(director.evaluateAt(6.2).subtitle).toBeNull();

    const msgCue = director.evaluateAt(8.5);
    expect(msgCue.subtitle?.speaker).toBe('Botin am Wassertrog');
    expect(msgCue.activeCue?.audioId).toBe('messenger_react_01');
    expect(msgCue.activeCue?.animClip).toBe('Messenger_Turn_To_Camera');
    expect(director.evaluateAt(13.8).subtitle).toBeNull();

    const lstCue = director.evaluateAt(16.0);
    expect(lstCue.subtitle?.speaker).toBe('Mann am Wassertrog');
    expect(lstCue.activeCue?.audioId).toBe('listener_reply_01');
    expect(director.evaluateAt(21.0).subtitle).toBeNull();

    expect(director.evaluateAt(20.14).endCardText).toBeNull();
    expect(director.evaluateAt(20.15).endCardText).toContain('Die Welt dreht sich weiter');
    expect(director.evaluateAt(20.15).subtitle).toBeNull();
  });

  it('aims the NPC gaze blends at the correct interview subjects', () => {
    const { director } = makeDirector();

    const messenger = director.evaluateAt(9.5);
    expect(messenger.messengerLookAtCam).toBeGreaterThan(0.5);
    expect(messenger.listenerLookAtCam).toBe(0);

    const pitcher = director.evaluateAt(14.6);
    expect(pitcher.listenerLookAtPitcher).toBeGreaterThan(0.5);

    const listener = director.evaluateAt(17.5);
    expect(listener.messengerLookAtCam).toBe(0);
    expect(listener.listenerLookAtCam).toBeGreaterThan(0.5);
  });

  it('triggers each canonical Gemini-TTS demo voice once and completes exactly once', () => {
    const { director, soundscape, clock, onComplete } = makeDirector();
    director.startLive();
    expect(soundscape.setDemoMode).toHaveBeenCalledWith(true);

    clock.advanceTo(0.5);
    director.updateLive();
    clock.advanceTo(0.6);
    director.updateLive();
    const wellCalls = (soundscape.playVoiceLine as ReturnType<typeof vi.fn>).mock.calls.filter(
      ([id]) => id === 'well1_overhear_01',
    );
    expect(wellCalls).toHaveLength(1);
    expect(wellCalls[0][1]).toEqual({ overrideSubtitle: false, volume: 0.96 });

    clock.advanceTo(7.5);
    director.updateLive();
    clock.advanceTo(14.8);
    director.updateLive();
    expect(soundscape.playVoiceLine).toHaveBeenCalledWith('messenger_react_01', {
      overrideSubtitle: false,
      volume: 1.12,
    });
    expect(soundscape.playVoiceLine).toHaveBeenCalledWith('listener_reply_01', {
      overrideSubtitle: false,
      volume: 1.14,
    });

    clock.advanceTo(22.0);
    expect(director.updateLive()).toBeNull();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(soundscape.setDemoMode).toHaveBeenLastCalledWith(false);

    clock.advanceTo(23.0);
    expect(director.updateLive()).toBeNull();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
