import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { EngineClock } from '../src/engine/clock';
import { DemoDirector } from '../src/game/demoDirector';
import type { CourtyardSoundscape } from '../src/game/soundscape';

function makeDirector() {
  const camera = new THREE.PerspectiveCamera(62, 9 / 16, 0.1, 120);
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

describe('DemoDirector deterministic 22-second timeline', () => {
  it('starts and ends on the authored camera keyframes', () => {
    const { director } = makeDirector();

    const first = director.evaluateAt(0);
    expect(first.camPos.x).toBeCloseTo(-0.55, 5);
    expect(first.camPos.y).toBeCloseTo(1.62, 5);
    expect(first.camPos.z).toBeCloseTo(0.85, 5);
    expect(first.fov).toBe(62);
    expect(first.stickerTop).toBeNull();
    expect(first.endCardText).toBeNull();
    expect(first.subtitle).toBeNull();

    const end = director.evaluateAt(director.durationSec);
    expect(end.camPos.x).toBeCloseTo(-0.05, 5);
    // Authored eye height 1.62 plus the final handheld breathing sine offset.
    expect(end.camPos.y).toBeCloseTo(1.624, 3);
    expect(end.camPos.z).toBeCloseTo(5.82, 5);
    expect(end.fov).toBeCloseTo(52, 5);
    expect(end.stickerTop).toBeNull();
    expect(end.endCardText).toContain('ostern-live.de');
    expect(end.subtitle).toBeNull();
    expect(end.messengerLookAtCam).toBe(0);
    expect(end.listenerLookAtCam).toBe(0);
  });

  it('is a pure function of demo time (identical output for identical t)', () => {
    const { director } = makeDirector();
    expect(director.evaluateAt(11.3)).toEqual(director.evaluateAt(11.3));
    expect(director.evaluateAt(19.75)).toEqual(director.evaluateAt(19.75));
  });

  it('toggles stickers, end card and subtitles only inside their windows', () => {
    const { director } = makeDirector();

    expect(director.evaluateAt(0.39).stickerTop).toBeNull();
    expect(director.evaluateAt(0.4).stickerTop).toBe('Jerusalem · 08:14 Uhr');
    expect(director.evaluateAt(19.2).stickerTop).toBe('Jerusalem · 08:14 Uhr');
    expect(director.evaluateAt(19.21).stickerTop).toBeNull();

    expect(director.evaluateAt(0.49).subtitle).toBeNull();
    expect(director.evaluateAt(0.5).subtitle?.speaker).toBe('Nachbarin am Brunnen');
    expect(director.evaluateAt(6.8).subtitle?.speaker).toBe('Nachbarin am Brunnen');
    expect(director.evaluateAt(6.81).subtitle).toBeNull();
    expect(director.evaluateAt(7.4).subtitle?.speaker).toBe('Botin am Wassertrog');
    expect(director.evaluateAt(14.7).subtitle?.speaker).toBe('Botin am Wassertrog');
    expect(director.evaluateAt(14.71).subtitle).toBeNull();
    expect(director.evaluateAt(15.0).subtitle?.speaker).toBe('Mann am Wassertrog');
    expect(director.evaluateAt(21.6).subtitle?.speaker).toBe('Mann am Wassertrog');
    expect(director.evaluateAt(21.61).subtitle).toBeNull();

    expect(director.evaluateAt(18.19).endCardText).toBeNull();
    expect(director.evaluateAt(18.2).endCardText).toContain('Die Welt dreht sich weiter');
  });

  it('aims the NPC gaze blends at the correct interview subjects', () => {
    const { director } = makeDirector();

    const messenger = director.evaluateAt(8.5);
    expect(messenger.messengerLookAtCam).toBeGreaterThan(0.3);
    expect(messenger.listenerLookAtCam).toBe(0);

    const listener = director.evaluateAt(17);
    expect(listener.messengerLookAtCam).toBe(0);
    expect(listener.listenerLookAtCam).toBeGreaterThan(0.5);
  });

  it('triggers each demo voice line once and completes exactly once', () => {
    const { director, soundscape, clock, onComplete } = makeDirector();
    director.startLive();
    expect(soundscape.setDemoMode).toHaveBeenCalledWith(true);

    clock.advanceTo(0.4);
    director.updateLive();
    clock.advanceTo(0.5);
    director.updateLive();
    const wellCalls = (soundscape.playVoiceLine as ReturnType<typeof vi.fn>).mock.calls.filter(
      ([id]) => id === 'demo_well_bg',
    );
    expect(wellCalls).toHaveLength(1);
    expect(wellCalls[0][1]).toEqual({ overrideSubtitle: false, volume: 0.95 });

    clock.advanceTo(7.3);
    director.updateLive();
    clock.advanceTo(14.9);
    director.updateLive();
    expect(soundscape.playVoiceLine).toHaveBeenCalledWith('demo_messenger_urgent', {
      overrideSubtitle: false,
      volume: 1.1,
    });
    expect(soundscape.playVoiceLine).toHaveBeenCalledWith('demo_listener_still', {
      overrideSubtitle: false,
      volume: 1.1,
    });

    clock.advanceTo(22.0); // -> completion
    expect(director.updateLive()).toBeNull();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(soundscape.setDemoMode).toHaveBeenLastCalledWith(false);

    clock.advanceTo(23.0);
    expect(director.updateLive()).toBeNull();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
