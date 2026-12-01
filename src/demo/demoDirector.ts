import * as THREE from 'three';
import { CourtyardSoundscape } from '../audio/soundscape';

export interface DemoFrameState {
  camPos: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov: number;
  stickerTop: string | null;
  endCardText: string | null;
  subtitle: { speaker: string; text: string } | null;
  messengerLookAtCam: number;
  listenerLookAtCam: number;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Choreographs the 22-second First-Person Story-Cam Demo-Clip both live in the app
 * AND deterministically for scripts/render_demo_clip.mjs!
 */
export class DemoDirector {
  public readonly durationSec = 22.0;
  public isRunning = false;
  private startTimeMs = 0;
  private triggeredVoices = new Set<string>();
  private stickerLayerEl: HTMLElement;
  private onComplete?: () => void;

  constructor(
    private camera: THREE.PerspectiveCamera,
    private soundscape: CourtyardSoundscape,
    onComplete: () => void,
  ) {
    this.onComplete = onComplete;
    this.stickerLayerEl = document.getElementById('live-sticker-layer')!;
  }

  public startLive(): void {
    this.isRunning = true;
    this.startTimeMs = performance.now();
    this.triggeredVoices.clear();
    this.soundscape.setDemoMode(true);
    this.stickerLayerEl.innerHTML = '';
  }

  public stopLive(): void {
    this.isRunning = false;
    this.soundscape.setDemoMode(false);
    this.stickerLayerEl.innerHTML = '';
  }

  /** Pure function of time t in [0, 22] so live playback & offline MP4 export use the exact same 3D choreography! */
  public evaluateAt(t: number): DemoFrameState {
    const pos = new THREE.Vector3();
    const look = new THREE.Vector3();
    let fov = 62;

    if (t < 7.0) {
      // Beat 1 (0–7s): Bustling courtyard at the well -> handheld pan right past working carpenter & chickens
      const u = smoothstep(0, 7.0, t);
      pos.set(
        THREE.MathUtils.lerp(-0.55, 0.85, u),
        1.62 + Math.sin(t * 2.8) * 0.014,
        THREE.MathUtils.lerp(0.85, 1.55, u),
      );
      if (t < 3.8) {
        const u1 = smoothstep(0, 3.8, t);
        look.set(
          THREE.MathUtils.lerp(-0.45, 0.65, u1),
          THREE.MathUtils.lerp(1.42, 1.38, u1),
          THREE.MathUtils.lerp(-1.95, -1.85, u1),
        );
      } else {
        const u2 = smoothstep(3.8, 7.0, t);
        look.set(
          THREE.MathUtils.lerp(0.65, 3.95, u2),
          THREE.MathUtils.lerp(1.38, 1.25, u2),
          THREE.MathUtils.lerp(-1.85, -2.05, u2),
        );
      }
    } else if (t < 15.0) {
      // Beat 2 (7–15s): Walk to WaterTrough; breathless Messenger speaks directly into Story-Cam
      const uWalk = smoothstep(7.0, 10.2, t);
      pos.set(
        THREE.MathUtils.lerp(0.85, 0.12, uWalk),
        1.62 + (t < 10.2 ? Math.sin(t * 6.2) * 0.022 : Math.sin(t * 1.7) * 0.005),
        THREE.MathUtils.lerp(1.55, 5.65, uWalk),
      );
      const uLook = smoothstep(7.0, 9.4, t);
      look.set(
        THREE.MathUtils.lerp(3.95, 0.36, uLook),
        THREE.MathUtils.lerp(1.25, 1.46, uLook),
        THREE.MathUtils.lerp(-2.05, 3.72, uLook),
      );
      fov = THREE.MathUtils.lerp(62, 56, smoothstep(9.0, 13.5, t));
    } else {
      // Beat 3 (15–22s): Pan to frozen Listener and the overturned SpilledPitcher pouring water into WaterTrough
      pos.set(
        THREE.MathUtils.lerp(0.12, -0.05, smoothstep(15.0, 22.0, t)),
        1.62 + Math.sin(t * 1.5) * 0.004,
        THREE.MathUtils.lerp(5.65, 5.82, smoothstep(15.0, 22.0, t)),
      );
      if (t < 18.4) {
        const uPan1 = smoothstep(15.0, 17.2, t);
        look.set(
          THREE.MathUtils.lerp(0.36, -0.35, uPan1),
          THREE.MathUtils.lerp(1.46, 1.34, uPan1),
          THREE.MathUtils.lerp(3.72, 4.35, uPan1),
        );
      } else {
        const uPan2 = smoothstep(18.4, 20.6, t);
        look.set(
          THREE.MathUtils.lerp(-0.35, 0.86, uPan2),
          THREE.MathUtils.lerp(1.34, 0.78, uPan2),
          THREE.MathUtils.lerp(4.35, 4.22, uPan2),
        );
      }
      fov = THREE.MathUtils.lerp(56, 52, smoothstep(18.0, 21.5, t));
    }

    // Stickers & End-Card
    const stickerTop = t >= 0.4 && t <= 19.2 ? 'Jerusalem · 08:14 Uhr' : null;
    const endCardText =
      t >= 18.2
        ? 'Die Welt dreht sich weiter. Für manche steht sie still. · ostern-live.de'
        : null;

    // Synchronized German Subtitles
    let subtitle: { speaker: string; text: string } | null = null;
    if (t >= 0.5 && t <= 6.8) {
      subtitle = {
        speaker: 'Nachbarin am Brunnen',
        text: 'Drei Schekel für Gerste auf dem Markt! Reich mir rasch den nächsten Krug, die Wäsche muss noch vor Mittag trocknen.',
      };
    } else if (t >= 7.4 && t <= 14.7) {
      subtitle = {
        speaker: 'Botin am Wassertrog',
        text: 'Glaubst du mir wenigstens? Der Stein am Grab war weggerollt – er lebt, und hier machen alle einfach weiter!',
      };
    } else if (t >= 15.0 && t <= 21.6) {
      subtitle = {
        speaker: 'Mann am Wassertrog',
        text: 'Lass ihn laufen. Heute Morgen war mir das noch wichtig. Jetzt nicht mehr.',
      };
    }

    return {
      camPos: pos,
      lookAt: look,
      fov,
      stickerTop,
      endCardText,
      subtitle,
      messengerLookAtCam: smoothstep(7.8, 9.2, t) * (1 - smoothstep(15.2, 16.5, t)),
      listenerLookAtCam: smoothstep(15.2, 16.4, t) * (1 - smoothstep(19.0, 20.5, t)),
    };
  }

  public applyStateToScene(state: DemoFrameState): void {
    this.camera.position.copy(state.camPos);
    this.camera.fov = state.fov;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(state.lookAt);

    // Render live DOM stickers for in-app playback
    this.stickerLayerEl.innerHTML = '';
    if (state.stickerTop) {
      const chip = document.createElement('div');
      chip.className = 'story-sticker-chip';
      chip.style.top = '13%';
      chip.style.left = '50%';
      chip.style.transform = 'translateX(-50%)';
      chip.textContent = state.stickerTop;
      this.stickerLayerEl.appendChild(chip);
    }
    if (state.endCardText) {
      const card = document.createElement('div');
      card.className = 'story-sticker-chip dark-endcard';
      card.textContent = state.endCardText;
      this.stickerLayerEl.appendChild(card);
    }
  }

  public updateLive(nowMs: number, onSub: (sp: string | null, tx: string | null) => void): DemoFrameState | null {
    if (!this.isRunning) return null;
    const t = (nowMs - this.startTimeMs) / 1000;

    if (t >= this.durationSec) {
      this.stopLive();
      onSub(null, null);
      this.onComplete?.();
      return null;
    }

    // Trigger spatial German voices at exact beat cues
    if (t >= 0.4 && !this.triggeredVoices.has('demo_well_bg')) {
      this.triggeredVoices.add('demo_well_bg');
      void this.soundscape.playVoiceLine('demo_well_bg', { overrideSubtitle: false, volume: 0.95 });
    }
    if (t >= 7.3 && !this.triggeredVoices.has('demo_messenger_urgent')) {
      this.triggeredVoices.add('demo_messenger_urgent');
      void this.soundscape.playVoiceLine('demo_messenger_urgent', { overrideSubtitle: false, volume: 1.1 });
    }
    if (t >= 14.9 && !this.triggeredVoices.has('demo_listener_still')) {
      this.triggeredVoices.add('demo_listener_still');
      void this.soundscape.playVoiceLine('demo_listener_still', { overrideSubtitle: false, volume: 1.1 });
    }

    const state = this.evaluateAt(t);
    this.applyStateToScene(state);
    if (state.subtitle) {
      onSub(state.subtitle.speaker, state.subtitle.text);
    } else {
      onSub(null, null);
    }
    return state;
  }
}
