/**
 * Deterministic 22-Second First-Person Story-Cam Demo Director (M5)
 *
 * Driven strictly by `EngineClock` (zero `performance.now()`, zero `Math.random()`, zero direct DOM mutation).
 * Loads `public/scenes/<sceneId>/demo_timeline.json` and resolves live GLB marker positions
 * (`CAM_Demo_*`, `POI_*`, `PROP_SpilledPitcher`) so live preview AND offline fixed-step HQ/MP4
 * capture produce bit-identical framing, character animation clips, subtitles, and Rhubarb lip-sync.
 */

import * as THREE from 'three';
import type { EngineClock } from '../engine/clock';
import { resolveSceneAssetUrl, type SceneManifest } from '../engine/sceneManifest';
import type { CourtyardSoundscape } from './soundscape';

export interface DemoVoiceCue {
  id: string;
  startSec: number;
  durationSec: number;
  speakerId: string;
  speakerLabel: string;
  animClip: string;
  lookTarget: string;
  emotion: string;
  volume: number;
  text: string;
}

export interface DemoStickerCue {
  startSec: number;
  endSec: number;
  text: string;
}

export interface DemoTimelineConfig {
  sceneId: string;
  version: string;
  durationSec: number;
  format: {
    aspect: string;
    eyeHeightM: number;
    baseFov: number;
  };
  markers: {
    start: string;
    well: string;
    carpenter: string;
    trough: string;
    messenger: string;
    pitcher: string;
    listener: string;
  };
  targets: {
    well: string;
    wellSpeaker: string;
    carpenter: string;
    carpenterBench: string;
    trough: string;
    messenger: string;
    pitcher: string;
    listener: string;
  };
  voices: DemoVoiceCue[];
  stickers: DemoStickerCue[];
  endCard: {
    startSec: number;
    endSec: number;
    text: string;
  };
}

export interface ActiveDemoCueState {
  audioId: string;
  speakerId: string;
  speakerLabel: string;
  animClip: string;
  lookTarget: string;
  emotion: string;
  text: string;
  elapsedInCueSec: number;
}

export interface DemoFrameState {
  camPos: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov: number;
  stickerTop: string | null;
  endCardText: string | null;
  subtitle: { speaker: string; text: string } | null;
  activeCue: ActiveDemoCueState | null;
  messengerLookAtCam: number;
  listenerLookAtCam: number;
  listenerLookAtPitcher: number;
  progress: number;
}

/**
 * Default canonical M5 22-second timeline aligned 1:1 with `demo_timeline.json`
 * and the real measured Gemini-TTS voice durations (zero voice overlap).
 */
export const DEFAULT_DEMO_TIMELINE: DemoTimelineConfig = {
  sceneId: 'hof-am-brunnen',
  version: '1.0.0',
  durationSec: 22.0,
  format: {
    aspect: '9:16',
    eyeHeightM: 1.62,
    baseFov: 60,
  },
  markers: {
    start: 'CAM_Demo_Start',
    well: 'CAM_Demo_Well',
    carpenter: 'CAM_Demo_Carpenter',
    trough: 'CAM_Demo_Trough',
    messenger: 'CAM_Demo_Messenger',
    pitcher: 'CAM_Demo_Pitcher',
    listener: 'CAM_Demo_Listener',
  },
  targets: {
    well: 'POI_CourtyardWell',
    wellSpeaker: 'POI_Well_1',
    carpenter: 'POI_Carpenter',
    carpenterBench: 'POI_CarpenterBench',
    trough: 'POI_WaterTrough',
    messenger: 'POI_Messenger',
    pitcher: 'PROP_SpilledPitcher',
    listener: 'POI_Listener',
  },
  voices: [
    {
      id: 'well1_overhear_01',
      startSec: 0.5,
      durationSec: 5.59,
      speakerId: 'NPC_Well_1',
      speakerLabel: 'Nachbarin am Brunnen',
      animClip: 'Well_Chat_Laugh',
      lookTarget: 'NPC_Well_2',
      emotion: 'entruestet_lebhaft',
      volume: 0.96,
      text: 'Zwei Münzen mehr für ein Maß Gerste! Die Händler tun so, als wäre immer noch Festwoche.',
    },
    {
      id: 'messenger_react_01',
      startSec: 7.5,
      durationSec: 5.82,
      speakerId: 'NPC_Messenger',
      speakerLabel: 'Botin am Wassertrog',
      animClip: 'Messenger_Turn_To_Camera',
      lookTarget: 'camera',
      emotion: 'atemlos_flehend',
      volume: 1.12,
      text: 'Warte – du bleibst stehen? Glaubst du mir wenigstens? Alle anderen laufen einfach vorbei…',
    },
    {
      id: 'listener_reply_01',
      startSec: 14.0,
      durationSec: 6.01,
      speakerId: 'NPC_Listener',
      speakerLabel: 'Mann am Wassertrog',
      animClip: 'Listener_Look_Pitcher',
      lookTarget: 'camera',
      emotion: 'ruhig_tief',
      volume: 1.14,
      text: 'Lass ihn laufen. Heute Morgen war mir das noch wichtig. Jetzt nicht mehr.',
    },
  ],
  stickers: [
    {
      startSec: 0.4,
      endSec: 6.6,
      text: '08:14 Uhr · Jerusalem · Hof am Brunnen',
    },
    {
      startSec: 8.6,
      endSec: 14.0,
      text: 'Alle machen einfach weiter…',
    },
  ],
  endCard: {
    startSec: 20.15,
    endSec: 22.0,
    text: 'Die Welt dreht sich weiter. Für manche steht sie still. · ostern-live.de',
  },
};

/** Fallback M2/M3 courtyard world coordinates (automatically overridden by live GLB nodes). */
interface ResolvedDemoPoints {
  camStart: THREE.Vector3;
  camWell: THREE.Vector3;
  camCarpenter: THREE.Vector3;
  camTrough: THREE.Vector3;
  camMessenger: THREE.Vector3;
  camPitcher: THREE.Vector3;
  camListener: THREE.Vector3;
  tgtWell: THREE.Vector3;
  tgtCarpenter: THREE.Vector3;
  tgtMessenger: THREE.Vector3;
  tgtPitcher: THREE.Vector3;
  tgtListener: THREE.Vector3;
}

function createDefaultDemoPoints(): ResolvedDemoPoints {
  return {
    camStart: new THREE.Vector3(-0.35, 1.62, -0.4),
    camWell: new THREE.Vector3(-0.35, 1.62, -1.2),
    camCarpenter: new THREE.Vector3(0.55, 1.62, -2.8),
    camTrough: new THREE.Vector3(-0.2, 1.62, 3.6),
    camMessenger: new THREE.Vector3(-0.52, 1.62, 2.55),
    camPitcher: new THREE.Vector3(-0.18, 1.52, 2.6),
    camListener: new THREE.Vector3(0.32, 1.62, 2.95),
    tgtWell: new THREE.Vector3(-0.55, 1.28, -5.45),
    tgtCarpenter: new THREE.Vector3(3.85, 1.28, -6.48),
    tgtMessenger: new THREE.Vector3(0.02, 1.44, 1.05),
    tgtPitcher: new THREE.Vector3(0.86, 0.64, 1.39),
    tgtListener: new THREE.Vector3(-0.88, 1.48, 1.9),
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

const _wp = new THREE.Vector3();

export class DemoDirector {
  public durationSec = DEFAULT_DEMO_TIMELINE.durationSec;
  public isRunning = false;

  private timeline: DemoTimelineConfig = DEFAULT_DEMO_TIMELINE;
  private points: ResolvedDemoPoints = createDefaultDemoPoints();
  private elapsedDemoSec = 0;
  private triggeredVoices = new Set<string>();

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly soundscape: CourtyardSoundscape,
    private readonly clock: EngineClock,
    private readonly onComplete: () => void,
  ) {}

  public getTimeline(): DemoTimelineConfig {
    return this.timeline;
  }

  public getVoiceCues(): readonly DemoVoiceCue[] {
    return this.timeline.voices;
  }

  /** Loads `demo_timeline.json` from `scene.json` (falling back safely to DEFAULT_DEMO_TIMELINE). */
  public async loadFromManifest(manifest: SceneManifest): Promise<boolean> {
    const relPath =
      manifest.demoTimeline ??
      (manifest.demo && manifest.demo.endsWith('.json') ? manifest.demo : null);
    if (!relPath) {
      this.timeline = DEFAULT_DEMO_TIMELINE;
      this.durationSec = this.timeline.durationSec;
      return false;
    }

    try {
      const url = resolveSceneAssetUrl(manifest.id, relPath);
      const res = await fetch(url);
      if (!res.ok) return false;
      const parsed = (await res.json()) as Partial<DemoTimelineConfig>;
      if (
        typeof parsed.durationSec === 'number' &&
        parsed.durationSec > 5 &&
        Array.isArray(parsed.voices) &&
        parsed.voices.length > 0
      ) {
        this.timeline = {
          ...DEFAULT_DEMO_TIMELINE,
          ...parsed,
          format: { ...DEFAULT_DEMO_TIMELINE.format, ...(parsed.format ?? {}) },
          markers: { ...DEFAULT_DEMO_TIMELINE.markers, ...(parsed.markers ?? {}) },
          targets: { ...DEFAULT_DEMO_TIMELINE.targets, ...(parsed.targets ?? {}) },
          endCard: { ...DEFAULT_DEMO_TIMELINE.endCard, ...(parsed.endCard ?? {}) },
        };
        this.durationSec = this.timeline.durationSec;
        return true;
      }
    } catch (err) {
      console.warn('[DemoDirector] Could not fetch demo_timeline.json, using defaults:', err);
    }
    return false;
  }

  /** Binds camera keyframes and look targets directly to GLB `CAM_Demo_*` / `POI_*` / `PROP_*` nodes. */
  public bindSceneMarkers(sceneNodes: {
    cams: Map<string, THREE.Object3D>;
    pois: Map<string, THREE.Object3D>;
    scene?: THREE.Object3D | null;
  }): void {
    const pts = createDefaultDemoPoints();
    const resolveNode = (name: string): THREE.Object3D | null =>
      sceneNodes.cams.get(name) ??
      sceneNodes.pois.get(name) ??
      sceneNodes.scene?.getObjectByName(name) ??
      null;

    const readPos = (name: string, target: THREE.Vector3, yOverride?: number) => {
      const obj = resolveNode(name);
      if (!obj) return;
      obj.getWorldPosition(_wp);
      target.set(_wp.x, yOverride !== undefined ? yOverride : _wp.y, _wp.z);
    };

    const m = this.timeline.markers;
    const tg = this.timeline.targets;

    readPos(m.well, pts.camWell, this.timeline.format.eyeHeightM);
    // Start slightly south of CAM_Demo_Well so Act 1 opens clearly in the sunlit courtyard facing the well women
    pts.camStart.set(pts.camWell.x, this.timeline.format.eyeHeightM, pts.camWell.z + 1.05);
    readPos(m.carpenter, pts.camCarpenter, this.timeline.format.eyeHeightM);
    readPos(m.trough, pts.camTrough, this.timeline.format.eyeHeightM);
    readPos(m.messenger, pts.camMessenger, this.timeline.format.eyeHeightM);
    readPos(m.pitcher, pts.camPitcher, 1.44);
    readPos(m.listener, pts.camListener, this.timeline.format.eyeHeightM);

    // Resolve look targets at natural human head / prop height
    const wellObj = resolveNode(tg.well);
    const wellSpkObj = resolveNode(tg.wellSpeaker);
    if (wellObj && wellSpkObj) {
      wellObj.getWorldPosition(_wp);
      const wx = _wp.x;
      const wz = _wp.z;
      wellSpkObj.getWorldPosition(_wp);
      pts.tgtWell.set((wx + _wp.x) * 0.5, 1.32, (wz + _wp.z) * 0.5);
    } else if (wellObj) {
      readPos(tg.well, pts.tgtWell, 1.28);
    }

    const carpObj = resolveNode(tg.carpenter);
    const benchObj = resolveNode(tg.carpenterBench);
    if (carpObj && benchObj) {
      carpObj.getWorldPosition(_wp);
      const cx = _wp.x;
      const cz = _wp.z;
      benchObj.getWorldPosition(_wp);
      pts.tgtCarpenter.set(cx * 0.65 + _wp.x * 0.35, 1.26, cz * 0.65 + _wp.z * 0.35);
    } else if (carpObj) {
      readPos(tg.carpenter, pts.tgtCarpenter, 1.32);
    }

    readPos(tg.messenger, pts.tgtMessenger, 1.44);
    readPos(tg.pitcher, pts.tgtPitcher, 0.64);
    readPos(tg.listener, pts.tgtListener, 1.48);

    this.points = pts;
  }

  public startLive(): void {
    this.isRunning = true;
    this.elapsedDemoSec = 0;
    this.triggeredVoices.clear();
    this.soundscape.setDemoMode(true);
  }

  public stopLive(): void {
    this.isRunning = false;
    this.elapsedDemoSec = 0;
    this.soundscape.setDemoMode(false);
  }

  public getProgress(): number {
    return THREE.MathUtils.clamp(this.elapsedDemoSec / this.durationSec, 0, 1);
  }

  /** Pure deterministic function of demo time `t` in [0, durationSec]. */
  public evaluateAt(tRaw: number): DemoFrameState {
    const t = THREE.MathUtils.clamp(tRaw, 0, this.durationSec);
    const p = this.points;
    const pos = new THREE.Vector3();
    const look = new THREE.Vector3();
    let fov = this.timeline.format.baseFov;

    if (t < 7.0) {
      // ACT 1 (0–7s): Everyday bustling morning — Well women -> Carpenter at Tekton bench
      if (t < 4.0) {
        const u = smoothstep(0.0, 4.0, t);
        pos.lerpVectors(p.camStart, p.camWell, u);
        pos.y += Math.sin(t * 2.8) * 0.012;
        look.copy(p.tgtWell);
        look.x += Math.sin(t * 0.9) * 0.12;
      } else {
        const u = smoothstep(4.0, 7.0, t);
        pos.lerpVectors(p.camWell, p.camCarpenter, u);
        pos.y += Math.sin(t * 3.1) * 0.013;
        look.lerpVectors(p.tgtWell, p.tgtCarpenter, smoothstep(4.0, 5.4, t));
      }
      fov = 60;
    } else if (t < 13.6) {
      // ACT 2 (7.0–13.6s): Brisk turn & steps to the Water Trough -> NPC_Messenger direct eye contact
      if (t < 8.4) {
        const uMove = smoothstep(7.0, 8.4, t);
        pos.lerpVectors(p.camTrough, p.camMessenger, uMove);
        pos.y += Math.sin(t * 6.4) * 0.018 * (1 - uMove * 0.65);
        const uLook = smoothstep(7.0, 8.1, t);
        look.lerpVectors(p.tgtCarpenter, p.tgtMessenger, uLook);
      } else {
        const uHold = smoothstep(8.4, 13.6, t);
        pos.copy(p.camMessenger);
        // Subtle documentary handheld sway while listening to breathless Messenger
        pos.x += Math.sin(t * 1.15) * 0.028;
        pos.y += Math.sin(t * 1.7) * 0.006;
        pos.z -= uHold * 0.1;
        look.copy(p.tgtMessenger);
        look.y += Math.sin(t * 1.3) * 0.012;
      }
      fov = THREE.MathUtils.lerp(60, 54, smoothstep(8.2, 12.8, t));
    } else {
      // ACT 3 (13.6–22.0s): Spilled clay pitcher pouring water -> NPC_Listener stillness -> End card
      if (t < 15.2) {
        const uPitch = smoothstep(13.6, 14.5, t);
        pos.lerpVectors(p.camMessenger, p.camPitcher, uPitch);
        pos.y += Math.sin(t * 1.6) * 0.005;
        look.lerpVectors(p.tgtMessenger, p.tgtPitcher, smoothstep(13.6, 14.3, t));
        fov = THREE.MathUtils.lerp(54, 50, uPitch);
      } else if (t < 19.2) {
        const uList = smoothstep(15.2, 16.4, t);
        pos.lerpVectors(p.camPitcher, p.camListener, uList);
        pos.x += Math.sin(t * 0.95) * 0.016;
        pos.y += Math.sin(t * 1.45) * 0.004;
        look.lerpVectors(p.tgtPitcher, p.tgtListener, smoothstep(15.2, 16.2, t));
        fov = THREE.MathUtils.lerp(50, 52, uList);
      } else {
        // Final 2.8s calm frame holding Listener + spilling pitcher + living background
        const uEnd = smoothstep(19.2, 22.0, t);
        pos.copy(p.camListener);
        pos.x += uEnd * 0.12;
        pos.z += uEnd * 0.18;
        pos.y += Math.sin(t * 1.4) * 0.004;
        // Blend gaze gently between Listener and spilling pitcher so both read cleanly in 9:16
        look.lerpVectors(
          p.tgtListener,
          new THREE.Vector3(
            (p.tgtListener.x + p.tgtPitcher.x) * 0.5,
            1.14,
            (p.tgtListener.z + p.tgtPitcher.z) * 0.5,
          ),
          uEnd * 0.72,
        );
        fov = THREE.MathUtils.lerp(52, 55, uEnd);
      }
    }

    // Active sticker lookup
    let stickerTop: string | null = null;
    for (const s of this.timeline.stickers) {
      if (t >= s.startSec && t <= s.endSec) {
        stickerTop = s.text;
        break;
      }
    }

    // End card lookup
    const endCardText =
      t >= this.timeline.endCard.startSec && t <= this.timeline.endCard.endSec
        ? this.timeline.endCard.text
        : null;

    // Active voice cue & subtitle lookup
    let activeCue: ActiveDemoCueState | null = null;
    let subtitle: { speaker: string; text: string } | null = null;
    for (const cue of this.timeline.voices) {
      if (t >= cue.startSec && t <= cue.startSec + cue.durationSec) {
        activeCue = {
          audioId: cue.id,
          speakerId: cue.speakerId,
          speakerLabel: cue.speakerLabel,
          animClip: cue.animClip,
          lookTarget: cue.lookTarget,
          emotion: cue.emotion,
          text: cue.text,
          elapsedInCueSec: t - cue.startSec,
        };
        subtitle = {
          speaker: cue.speakerLabel,
          text: cue.text,
        };
        break;
      }
    }

    const messengerLookAtCam =
      smoothstep(7.2, 8.2, t) * (1 - smoothstep(13.5, 14.3, t));
    const listenerLookAtPitcher =
      smoothstep(13.7, 14.4, t) * (1 - smoothstep(15.3, 16.0, t));
    const listenerLookAtCam =
      smoothstep(15.4, 16.2, t) * (1 - smoothstep(20.8, 21.8, t));

    return {
      camPos: pos,
      lookAt: look,
      fov,
      stickerTop,
      endCardText,
      subtitle,
      activeCue,
      messengerLookAtCam,
      listenerLookAtCam,
      listenerLookAtPitcher,
      progress: THREE.MathUtils.clamp(t / this.durationSec, 0, 1),
    };
  }

  public applyCameraState(state: DemoFrameState): void {
    this.camera.position.copy(state.camPos);
    this.camera.fov = state.fov;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(state.lookAt);
  }

  public updateLive(): DemoFrameState | null {
    if (!this.isRunning) return null;
    // Unclamped delta guarantees 22 s ± 0.5 s real wall time even under 4x CPU throttling (Bibel §10)
    this.elapsedDemoSec += this.clock.unclampedDelta();
    const t = this.elapsedDemoSec;

    if (t >= this.durationSec) {
      this.stopLive();
      this.onComplete();
      return null;
    }

    for (const cue of this.timeline.voices) {
      if (t >= cue.startSec && !this.triggeredVoices.has(cue.id)) {
        this.triggeredVoices.add(cue.id);
        void this.soundscape
          .playVoiceLine(cue.id, { overrideSubtitle: false, volume: cue.volume })
          .catch((err) => console.warn(`[DemoDirector] Demo voice "${cue.id}" failed:`, err));
      }
    }

    const state = this.evaluateAt(t);
    this.applyCameraState(state);
    return state;
  }
}
