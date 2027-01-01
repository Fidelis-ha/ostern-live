/**
 * Spatial Courtyard Soundscape, 4-Bus Mixer & Focus-Zone Ducking (Bibel §2 & §9)
 *
 * - 4 dedicated Web Audio buses (`ambient`, `zones`, `dialog`, `ui`) routed into master + recorder.
 * - Spawns `THREE.PositionalAudio` emitters from `AUDIO_*` empties + `ambient_manifest.json`,
 *   with automatic fallback to `scene.json` zones & legacy ambient files.
 * - Guarantees persistent water trickle at the spilled pitcher (`PROP_SpilledPitcher` / `WaterTrough`).
 * - Focus logic (proximity < 3.5 m + camera gaze direction) highlights the conversation zone and
 *   ducks surrounding courtyard ambience & other zones by ~6 dB.
 * - Unlocks Web Audio automatically on the very first user gesture (iOS Safari silent-buffer unlock).
 * - Loads `<id>.lipsync.json` alongside voice lines and exposes live playback time & lipsync data.
 */

import * as THREE from 'three';
import type { EngineClock, SeededRng } from '../engine/clock';
import { resolveSceneAssetUrl, type SceneManifest } from '../engine/sceneManifest';
import type { SubtitleCue, VoiceLineEntry, VoicesManifest } from '../types';
import { OVERHEAR_ZONES } from '../data/dialogues';
import {
  computeFocusMixState,
  parseAmbientManifest,
  type AmbientManifest,
  type AmbientManifestEmitter,
  type AudioBusId,
  type FocusMixResult,
  type FocusZoneSample,
} from './audioMixer';
import { LipsyncCache, type LipsyncData } from './lipsync';
import type { DialogLine } from './dialogRuntime';

interface ZoneAudioNodes {
  zoneId: string;
  voiceSpeaker: THREE.PositionalAudio;
  voiceGain: GainNode;
  analyser: AnalyserNode;
  timeData: Uint8Array<ArrayBuffer>;
  anchor: THREE.Object3D;
}

interface SpatialEmitterRuntime {
  id: string;
  zoneId: string | null;
  bus: 'ambient' | 'zones';
  preserveInZoneFocus: boolean;
  baseVolume: number;
  audio: THREE.Audio | THREE.PositionalAudio;
  gainNode: GainNode;
  anchor?: THREE.Object3D;
}

export interface ActiveVoicePlayback {
  voiceId: string;
  speakerId: string;
  speakerLabel: string;
  startedAtSec: number;
  durationSec: number;
  lipsync: LipsyncData | null;
}

const _camForward = new THREE.Vector3();
const _nodeWorldPos = new THREE.Vector3();

const FALLBACK_ZONE_POSITIONS: Record<string, [number, number, number]> = {
  WaterTrough: [1.16, 0.72, 1.2],
  CourtyardWell: [-0.3, 0.9, -5.6],
  CarpenterBench: [3.45, 1.05, -6.55],
  GrainCorner: [-2.8, 0.85, -0.65],
};

/**
 * Resolves the ambient audio subdirectory prefix for a scene manifest (Fix H5 + M5).
 * - If `manifest.audio.ambient` is configured (e.g. `audio/ambient/ambient_manifest.json`),
 *   derives the exact directory prefix (`audio/ambient/`).
 * - Otherwise (no custom `ambient_manifest.json` yet, or `legacy: true`), cleanly falls back
 *   to `legacy/audio/ambient/` so ambient & footstep loops play with zero 404s even after
 *   voices have migrated to `audio/voices/` (Prompt 06).
 */
export function resolveAmbientAssetPrefix(manifest: SceneManifest | null): string {
  if (manifest?.legacy) return 'legacy/audio/ambient/';
  const ambientManifestPath = manifest?.audio?.ambient;
  if (ambientManifestPath) {
    const slashIdx = ambientManifestPath.lastIndexOf('/');
    return slashIdx >= 0 ? ambientManifestPath.slice(0, slashIdx + 1) : 'audio/ambient/';
  }
  return 'legacy/audio/ambient/';
}

export class CourtyardSoundscape {
  public readonly listener: THREE.AudioListener;
  public readonly recordDestination: MediaStreamAudioDestinationNode;
  public readonly lipsyncCache = new LipsyncCache();
  public manifest: VoicesManifest | null = null;
  public ambientManifest: AmbientManifest | null = null;
  public muted = false;

  // 4-Bus Mixer GainNodes (Ambient, Zonen, Dialog, UI) -> Master -> AudioListener.gain
  private readonly buses: Record<AudioBusId, GainNode>;
  private readonly masterBus: GainNode;

  private audioLoader = new THREE.AudioLoader();
  private bufferCache = new Map<string, AudioBuffer>();
  private zoneNodes = new Map<string, ZoneAudioNodes>();
  private spatialEmitters: SpatialEmitterRuntime[] = [];
  private focusZones: FocusZoneSample[] = [];
  private currentFocusState: FocusMixResult = {
    focusedZoneId: null,
    focusStrength: 0,
    ambientBusMultiplier: 1,
    dialogBusMultiplier: 1,
    zoneMultipliers: {},
  };

  private footstepBuffer?: AudioBuffer;
  private footstepAudio?: THREE.Audio;
  private uiClickOscUnlocked = false;

  private sceneManifest: SceneManifest | null = null;
  private sceneAudioNodes = new Map<string, THREE.Object3D>();
  private scenePois = new Map<string, THREE.Object3D>();
  private sceneRootRef: THREE.Scene | null = null;

  private initialized = false;
  private initPromise: Promise<void> | null = null;
  private iosUnlockBound = false;
  private iosUnlockCleanup: Array<() => void> = [];

  private demoModeActive = false;
  private activeInterview = false;
  private activeInterviewZoneId: string | null = null;
  private overhearCooldowns = new Map<string, number>();
  private overhearCursor = new Map<string, number>();
  private inkOverhearLines = new Map<string, DialogLine[]>();

  private activeVoice: ActiveVoicePlayback | null = null;
  private voicePlaySeq = 0;
  private disposed = false;
  private currentSubtitle: {
    speaker: string;
    text: string;
    untilSec: number;
    zone: string | null;
    isOverhear: boolean;
  } | null = null;
  public recordedSubtitleCues: SubtitleCue[] = [];
  private recordingStartSimSec: number | null = null;
  private readonly footstepRng: SeededRng;

  private onSubtitleChange?: (speaker: string | null, text: string | null) => void;
  private onSpeakerTalking?: (speakerId: string | null) => void;
  private onOverhearLine?: (line: DialogLine) => void;

  constructor(
    private readonly camera: THREE.Camera,
    private readonly clock: EngineClock,
    rng: SeededRng,
  ) {
    this.footstepRng = rng.fork('footstep-pitch');
    this.listener = new THREE.AudioListener();
    camera.add(this.listener);

    const ctx = this.listener.context;
    this.masterBus = ctx.createGain();
    this.masterBus.gain.value = 1.0;

    this.buses = {
      ambient: ctx.createGain(),
      zones: ctx.createGain(),
      dialog: ctx.createGain(),
      ui: ctx.createGain(),
    };
    this.buses.ambient.gain.value = 1.0;
    this.buses.zones.gain.value = 1.0;
    this.buses.dialog.gain.value = 1.0;
    this.buses.ui.gain.value = 1.0;

    this.buses.ambient.connect(this.masterBus);
    this.buses.zones.connect(this.masterBus);
    this.buses.dialog.connect(this.masterBus);
    this.buses.ui.connect(this.masterBus);
    this.masterBus.connect(this.listener.getInput());

    this.recordDestination = ctx.createMediaStreamDestination();
    this.listener.gain.connect(this.recordDestination);

    this.installFirstGestureIosUnlock();
  }

  public setCallbacks(
    onSub: (speaker: string | null, text: string | null) => void,
    onTalk: (speakerId: string | null) => void,
    onOverhear?: (line: DialogLine) => void,
  ): void {
    this.onSubtitleChange = onSub;
    this.onSpeakerTalking = onTalk;
    this.onOverhearLine = onOverhear;
  }

  public setInkOverhearLines(zoneId: string, lines: DialogLine[]): void {
    if (lines.length > 0) {
      this.inkOverhearLines.set(zoneId, lines);
    }
  }

  public getFocusMixState(): FocusMixResult {
    return this.currentFocusState;
  }

  public getActiveVoicePlayback(): ActiveVoicePlayback | null {
    return this.activeVoice;
  }

  public async preloadManifest(
    sceneManifest: SceneManifest,
    sceneNodes?: {
      audioNodes: Map<string, THREE.Object3D>;
      pois: Map<string, THREE.Object3D>;
      scene: THREE.Scene;
    },
  ): Promise<void> {
    this.sceneManifest = sceneManifest;
    if (sceneNodes) {
      this.sceneAudioNodes = sceneNodes.audioNodes;
      this.scenePois = sceneNodes.pois;
      this.sceneRootRef = sceneNodes.scene;
    }

    this.buildFocusZones(sceneManifest);

    // 1. Voices manifest
    const voicesUrl = resolveSceneAssetUrl(sceneManifest.id, sceneManifest.audio.voices);
    try {
      const res = await fetch(voicesUrl);
      if (res.ok) {
        this.manifest = (await res.json()) as VoicesManifest;
      } else {
        console.warn(`[Soundscape] Could not load voices manifest at ${voicesUrl}`);
      }
    } catch (err) {
      console.warn(`[Soundscape] Voices manifest fetch failed:`, err);
    }

    // 2. Optional ambient_manifest.json
    if (sceneManifest.audio.ambient) {
      const ambientUrl = resolveSceneAssetUrl(sceneManifest.id, sceneManifest.audio.ambient);
      try {
        const res = await fetch(ambientUrl);
        if (res.ok) {
          const raw = (await res.json()) as unknown;
          this.ambientManifest = parseAmbientManifest(raw);
        }
      } catch (err) {
        console.warn(`[Soundscape] Optional ambient manifest fetch skipped:`, err);
      }
    }
  }

  private buildFocusZones(manifest: SceneManifest): void {
    this.focusZones = [];
    for (const z of manifest.zones) {
      const poiObj =
        this.scenePois.get(z.poi) ??
        this.scenePois.get(`POI_${z.poi}`) ??
        this.sceneRootRef?.getObjectByName(z.poi) ??
        this.sceneRootRef?.getObjectByName(`POI_${z.poi}`);

      if (poiObj) {
        poiObj.getWorldPosition(_nodeWorldPos);
        this.focusZones.push({
          id: z.id,
          x: _nodeWorldPos.x,
          z: _nodeWorldPos.z,
          radius: z.radius || 3.5,
        });
      } else {
        const fallback = FALLBACK_ZONE_POSITIONS[z.id];
        if (fallback) {
          this.focusZones.push({
            id: z.id,
            x: fallback[0],
            z: fallback[2],
            radius: z.radius || 3.5,
          });
        }
      }
    }

    // Ensure standard courtyard zones exist even if manifest omits them
    if (this.focusZones.length === 0) {
      for (const oz of OVERHEAR_ZONES) {
        this.focusZones.push({
          id: oz.zone,
          x: oz.center.x,
          z: oz.center.z,
          radius: 3.5,
        });
      }
    }
  }

  private resolveAmbientUrl(filename: string): string {
    const id = this.sceneManifest?.id ?? 'hof-am-brunnen';
    if (/^(https?:)?\//.test(filename)) {
      return resolveSceneAssetUrl(id, filename);
    }
    if (filename.includes('/')) {
      return resolveSceneAssetUrl(id, filename);
    }
    const prefix = resolveAmbientAssetPrefix(this.sceneManifest);
    return resolveSceneAssetUrl(id, `${prefix}${filename}`);
  }

  private resolveVoiceUrl(filename: string): string {
    const id = this.sceneManifest?.id ?? 'hof-am-brunnen';
    return resolveSceneAssetUrl(id, filename);
  }

  private loadBuffer(url: string): Promise<AudioBuffer> {
    const cached = this.bufferCache.get(url);
    if (cached) return Promise.resolve(cached);
    return new Promise((resolve, reject) => {
      this.audioLoader.load(
        url,
        (buf) => {
          this.bufferCache.set(url, buf);
          resolve(buf);
        },
        undefined,
        (err) => reject(err),
      );
    });
  }

  /**
   * Installs a global one-time first-user-gesture hook to unlock Web Audio on iOS Safari
   * (resumes AudioContext + plays a 1-sample silent buffer).
   */
  private installFirstGestureIosUnlock(): void {
    if (this.iosUnlockBound || typeof window === 'undefined') return;
    this.iosUnlockBound = true;

    const unlock = () => {
      const ctx = this.listener.context;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      if (!this.uiClickOscUnlocked) {
        try {
          const silent = ctx.createBuffer(1, 1, 22050);
          const src = ctx.createBufferSource();
          src.buffer = silent;
          src.connect(ctx.destination);
          src.start(0);
          this.uiClickOscUnlocked = true;
        } catch {
          // ignore locked audio context errors before gesture
        }
      }

      if (this.sceneRootRef && !this.initialized && !this.initPromise) {
        void this.unlockAndStartAmbient(this.sceneRootRef).catch(() => {});
      }

      for (const cleanup of this.iosUnlockCleanup) {
        cleanup();
      }
      this.iosUnlockCleanup = [];
    };

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'touchend', 'keydown'];
    for (const ev of events) {
      window.addEventListener(ev, unlock, { capture: true, passive: true });
      this.iosUnlockCleanup.push(() => window.removeEventListener(ev, unlock, { capture: true }));
    }
  }

  public async unlockAndStartAmbient(scene: THREE.Scene): Promise<void> {
    this.sceneRootRef = scene;
    const ctx = this.listener.context;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (!this.uiClickOscUnlocked) {
      try {
        const silent = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
        this.uiClickOscUnlocked = true;
      } catch {
        // ignore
      }
    }

    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this.setupAudioGraph(scene)
      .then(() => {
        this.initialized = true;
      })
      .finally(() => {
        this.initPromise = null;
      });

    return this.initPromise;
  }

  private async setupAudioGraph(scene: THREE.Scene): Promise<void> {
    const ctx = this.listener.context;

    // 1. Setup voice anchors on `dialog` bus for all zones
    const zonesToCreate =
      this.focusZones.length > 0
        ? this.focusZones
        : Object.entries(FALLBACK_ZONE_POSITIONS).map(([id, [x, , z]]) => ({
            id,
            x,
            z,
            radius: 3.5,
          }));

    for (const z of zonesToCreate) {
      const anchor = new THREE.Object3D();
      anchor.name = `AudioVoiceAnchor_${z.id}`;
      const y = FALLBACK_ZONE_POSITIONS[z.id]?.[1] ?? 1.2;
      anchor.position.set(z.x, y, z.z);
      scene.add(anchor);

      const voiceSpeaker = new THREE.PositionalAudio(this.listener);
      voiceSpeaker.setRefDistance(5.5);
      voiceSpeaker.setMaxDistance(26.0);
      voiceSpeaker.setRolloffFactor(0.85);
      voiceSpeaker.setVolume(1.0);

      // Route PositionalAudio through dedicated per-zone dialog gain -> dialogBus
      const voiceGain = ctx.createGain();
      voiceGain.gain.value = 1.0;
      voiceSpeaker.gain.disconnect();
      voiceSpeaker.gain.connect(voiceGain);
      voiceGain.connect(this.buses.dialog);

      anchor.add(voiceSpeaker);

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      voiceGain.connect(analyser);
      const timeData = new Uint8Array(analyser.fftSize);

      this.zoneNodes.set(z.id, {
        zoneId: z.id,
        voiceSpeaker,
        voiceGain,
        analyser,
        timeData,
        anchor,
      });
    }

    // 2. Footsteps routed to `ui` bus
    try {
      this.footstepBuffer = await this.loadBuffer(this.resolveAmbientUrl('footstep_earth.mp3'));
      this.footstepAudio = new THREE.Audio(this.listener);
      this.footstepAudio.setBuffer(this.footstepBuffer);
      this.footstepAudio.setVolume(0.24);
      this.footstepAudio.gain.disconnect();
      this.footstepAudio.gain.connect(this.buses.ui);
    } catch {
      // optional footstep sample
    }

    // 3. Build emitter list from ambient_manifest.json + AUDIO_* empties (or fallback defaults)
    const emitterConfigs = this.buildEmitterPlan(scene);

    for (const cfg of emitterConfigs) {
      try {
        const buf = await this.loadBuffer(this.resolveAmbientUrl(cfg.file));
        const busKey: 'ambient' | 'zones' = cfg.bus ?? (cfg.positional ? 'zones' : 'ambient');
        const emitterGain = ctx.createGain();
        emitterGain.gain.value = 1.0;
        emitterGain.connect(this.buses[busKey]);

        if (cfg.positional) {
          const posAudio = new THREE.PositionalAudio(this.listener);
          posAudio.setBuffer(buf);
          posAudio.setRefDistance(cfg.refDistance ?? 2.0);
          posAudio.setMaxDistance(cfg.maxDistance ?? 15.0);
          posAudio.setRolloffFactor(cfg.rolloffFactor ?? 1.35);
          posAudio.setLoop(cfg.loop !== false);
          posAudio.setVolume(cfg.volume ?? 0.6);
          posAudio.gain.disconnect();
          posAudio.gain.connect(emitterGain);

          const anchor = this.resolveEmitterAnchor(scene, cfg);
          anchor.add(posAudio);
          posAudio.play();

          this.spatialEmitters.push({
            id: cfg.id,
            zoneId: cfg.zone ?? null,
            bus: busKey,
            preserveInZoneFocus: Boolean(cfg.preserveInZoneFocus),
            baseVolume: cfg.volume ?? 0.6,
            audio: posAudio,
            gainNode: emitterGain,
            anchor: anchor.name.startsWith('AudioEmitterAnchor_') ? anchor : undefined,
          });
        } else {
          const globalAudio = new THREE.Audio(this.listener);
          globalAudio.setBuffer(buf);
          globalAudio.setLoop(cfg.loop !== false);
          globalAudio.setVolume(cfg.volume ?? 0.34);
          globalAudio.gain.disconnect();
          globalAudio.gain.connect(emitterGain);
          globalAudio.play();

          this.spatialEmitters.push({
            id: cfg.id,
            zoneId: cfg.zone ?? null,
            bus: busKey,
            preserveInZoneFocus: false,
            baseVolume: cfg.volume ?? 0.34,
            audio: globalAudio,
            gainNode: emitterGain,
          });
        }
      } catch (err) {
        console.warn(`[Soundscape] Optional emitter "${cfg.id}" skipped:`, err);
      }
    }
  }

  private buildEmitterPlan(scene: THREE.Scene): AmbientManifestEmitter[] {
    if (this.ambientManifest && this.ambientManifest.emitters.length > 0) {
      const list = [...this.ambientManifest.emitters];
      // Guarantee persistent pitcher water emitter is present
      const hasWater = list.some(
        (e) => e.id.includes('water') || e.zone === 'WaterTrough' || e.preserveInZoneFocus,
      );
      if (!hasWater) {
        list.push(this.createPitcherWaterEmitterConfig(scene));
      }
      return list;
    }

    // Default plan from scene.json + AUDIO_* empties + guaranteed pitcher water loop
    const defaults: AmbientManifestEmitter[] = [
      {
        id: 'courtyard_murmur',
        file: 'courtyard_murmur.mp3',
        bus: 'ambient',
        positional: false,
        loop: true,
        volume: 0.34,
      },
      this.createPitcherWaterEmitterConfig(scene),
      {
        id: 'chickens_goat_loop',
        file: 'chickens_goat_loop.mp3',
        node: 'AUDIO_ChickensGoat',
        zone: 'CourtyardWell',
        bus: 'zones',
        positional: true,
        loop: true,
        volume: 0.42,
        refDistance: 2.6,
        maxDistance: 15.0,
        rolloffFactor: 1.35,
        position: FALLBACK_ZONE_POSITIONS.CourtyardWell,
      },
      {
        id: 'carpenter_work_loop',
        file: 'carpenter_work_loop.mp3',
        node: 'AUDIO_Carpenter',
        zone: 'CarpenterBench',
        bus: 'zones',
        positional: true,
        loop: true,
        volume: 0.68,
        refDistance: 2.4,
        maxDistance: 15.0,
        rolloffFactor: 1.35,
        position: FALLBACK_ZONE_POSITIONS.CarpenterBench,
      },
    ];

    return defaults;
  }

  private createPitcherWaterEmitterConfig(scene: THREE.Scene): AmbientManifestEmitter {
    // Prefer AUDIO_WaterSpill / AUDIO_WaterPitcher / PROP_SpilledPitcher exact world coordinates
    const pitcherNode =
      this.sceneAudioNodes.get('AUDIO_WaterSpill') ??
      this.sceneAudioNodes.get('AUDIO_WaterPitcher') ??
      this.sceneAudioNodes.get('AUDIO_WaterTrough') ??
      scene.getObjectByName('PROP_SpilledPitcher') ??
      scene.getObjectByName('SpilledWaterStream');

    let pos: [number, number, number] = FALLBACK_ZONE_POSITIONS.WaterTrough;
    if (pitcherNode) {
      pitcherNode.getWorldPosition(_nodeWorldPos);
      pos = [_nodeWorldPos.x, _nodeWorldPos.y, _nodeWorldPos.z];
    }

    return {
      id: 'water_spill_loop',
      file: 'water_spill_loop.mp3',
      node: pitcherNode?.name,
      zone: 'WaterTrough',
      bus: 'zones',
      positional: true,
      loop: true,
      volume: 0.82,
      refDistance: 1.5,
      maxDistance: 14.0,
      rolloffFactor: 1.4,
      preserveInZoneFocus: true,
      position: pos,
    };
  }

  private resolveEmitterAnchor(scene: THREE.Scene, cfg: AmbientManifestEmitter): THREE.Object3D {
    if (cfg.node) {
      const existing =
        this.sceneAudioNodes.get(cfg.node) ??
        this.scenePois.get(cfg.node) ??
        scene.getObjectByName(cfg.node);
      if (existing) return existing;
    }

    const anchor = new THREE.Object3D();
    anchor.name = `AudioEmitterAnchor_${cfg.id}`;
    if (cfg.position) {
      anchor.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);
    } else if (cfg.zone && FALLBACK_ZONE_POSITIONS[cfg.zone]) {
      const [x, y, z] = FALLBACK_ZONE_POSITIONS[cfg.zone];
      anchor.position.set(x, y, z);
    }
    scene.add(anchor);
    return anchor;
  }

  /** Returns [0..1] live speech amplitude envelope for procedural lip-sync fallback. */
  public getActiveSpeechLevel(): number {
    if (!this.initialized) return 0;
    let maxRms = 0;
    for (const zn of this.zoneNodes.values()) {
      if (!zn.voiceSpeaker.isPlaying) continue;
      zn.analyser.getByteTimeDomainData(zn.timeData);
      let sumSq = 0;
      for (let i = 0; i < zn.timeData.length; i++) {
        const v = (zn.timeData[i] - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / zn.timeData.length);
      if (rms > maxRms) maxRms = rms;
    }
    return Math.min(1.0, maxRms * 4.2);
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.listener.setMasterVolume(this.muted ? 0 : 1);
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.listener.setMasterVolume(this.muted ? 0 : 1);
  }

  public playFootstep(): void {
    if (!this.initialized || this.muted || !this.footstepAudio || !this.footstepBuffer) return;
    if (this.footstepAudio.isPlaying) {
      this.footstepAudio.stop();
    }
    this.footstepAudio.setPlaybackRate(0.92 + this.footstepRng.next() * 0.18);
    this.footstepAudio.play();
  }

  public setRecordingState(recording: boolean): void {
    const nowSec = this.clock.now();
    if (recording) {
      this.recordedSubtitleCues = [];
      this.recordingStartSimSec = nowSec;
      if (this.currentSubtitle) {
        const rem = Math.max(0.5, this.currentSubtitle.untilSec - nowSec);
        this.recordedSubtitleCues.push({
          startSec: 0,
          endSec: rem,
          speaker: this.currentSubtitle.speaker,
          text: this.currentSubtitle.text,
        });
      }
    } else {
      this.recordingStartSimSec = null;
    }
  }

  public setInterviewMode(active: boolean, zoneId: string | null = null): void {
    this.activeInterview = active;
    this.activeInterviewZoneId = active ? zoneId : null;
  }

  public setDemoMode(active: boolean): void {
    this.demoModeActive = active;
    this.stopAllZoneVoices();
  }

  public stopAllZoneVoices(): void {
    this.voicePlaySeq += 1;
    for (const zn of this.zoneNodes.values()) {
      if (zn.voiceSpeaker.isPlaying) {
        zn.voiceSpeaker.stop();
      }
    }
    this.activeVoice = null;
    this.currentSubtitle = null;
    this.onSubtitleChange?.(null, null);
    this.onSpeakerTalking?.(null);
  }

  /**
   * Plays a voice line by ID (with optional text/speaker override from Ink DialogRuntime).
   * Always emits live subtitles even if audio has not finished unlocking or an MP3 is absent.
   * Uses a monotonic sequence token so superseded/stopped lines never resume after async loads (Review M4).
   */
  public async playVoiceLine(
    voiceId: string | null,
    options?: {
      overrideSubtitle?: boolean;
      volume?: number;
      fallbackSpeakerId?: string | null;
      fallbackSpeakerLabel?: string | null;
      fallbackText?: string | null;
      fallbackZone?: string | null;
      fallbackDurationSec?: number;
      isOverhear?: boolean;
    },
  ): Promise<{ entry: VoiceLineEntry | null; durationSec: number }> {
    const seq = ++this.voicePlaySeq;
    const entry = voiceId && this.manifest ? this.manifest.lines[voiceId] ?? null : null;
    const speakerId = options?.fallbackSpeakerId ?? entry?.speaker ?? null;
    const speakerLabel = options?.fallbackSpeakerLabel || entry?.speakerLabel || '';
    const text = options?.fallbackText || entry?.text || '';
    const zone = options?.fallbackZone ?? entry?.zone ?? 'WaterTrough';
    let durationSec = entry?.duration ?? options?.fallbackDurationSec ?? Math.max(2.6, Math.min(8.5, text.length * 0.055));

    const showSub = options?.overrideSubtitle !== false;
    const nowSec = this.clock.now();

    let resolvedVoiceUrl: string | null = null;
    if (entry?.file) {
      try {
        resolvedVoiceUrl = this.resolveVoiceUrl(entry.file);
      } catch (err) {
        console.warn(`[Soundscape] Invalid voice asset path for ${voiceId}:`, err);
      }
    }

    // Load optional <id>.lipsync.json in parallel / cached
    let lipsync: LipsyncData | null = null;
    if (entry && voiceId && resolvedVoiceUrl) {
      try {
        lipsync = await this.lipsyncCache.loadForAudioFile(voiceId, resolvedVoiceUrl);
      } catch (err) {
        console.warn(`[Soundscape] Lipsync load skipped for ${voiceId}:`, err);
      }
    }
    if (this.disposed || seq !== this.voicePlaySeq) {
      return { entry, durationSec };
    }

    if (entry && resolvedVoiceUrl && this.initialized) {
      try {
        const ctx = this.listener.context;
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        if (this.disposed || seq !== this.voicePlaySeq) {
          return { entry, durationSec };
        }
        const buf = await this.loadBuffer(resolvedVoiceUrl);
        if (this.disposed || seq !== this.voicePlaySeq) {
          return { entry, durationSec };
        }
        durationSec = buf.duration;

        const zNode = this.zoneNodes.get(zone) ?? this.zoneNodes.get('WaterTrough');
        if (zNode) {
          if (zNode.voiceSpeaker.isPlaying) {
            zNode.voiceSpeaker.stop();
          }
          zNode.voiceSpeaker.setBuffer(buf);
          zNode.voiceSpeaker.setVolume(options?.volume ?? 1.05);
          zNode.voiceSpeaker.play();
        }
      } catch (err) {
        console.warn(`[Soundscape] Voice playback skipped for ${voiceId}:`, err);
      }
    }

    if (this.disposed || seq !== this.voicePlaySeq) {
      return { entry, durationSec };
    }

    if (speakerId) {
      this.activeVoice = {
        voiceId: voiceId ?? `text_${nowSec.toFixed(2)}`,
        speakerId,
        speakerLabel,
        startedAtSec: nowSec,
        durationSec,
        lipsync,
      };
    }

    if (showSub && text.length > 0) {
      this.currentSubtitle = {
        speaker: speakerLabel,
        text,
        untilSec: nowSec + durationSec + 0.35,
        zone,
        isOverhear: options?.isOverhear === true,
      };
      this.onSubtitleChange?.(speakerLabel, text);
      this.onSpeakerTalking?.(speakerId);

      if (this.recordingStartSimSec !== null) {
        const startRel = Math.max(0, nowSec - this.recordingStartSimSec);
        this.recordedSubtitleCues.push({
          startSec: startRel,
          endSec: startRel + durationSec,
          speaker: speakerLabel,
          text,
        });
      }
    }

    return { entry, durationSec };
  }

  public update(
    playerPos: THREE.Vector3,
    allowOverhear = true,
    windowObservation?: {
      hasWindows: boolean;
      windowClarity: number;
      observedZoneId: string | null;
      heroSceneActive: boolean;
      justTriggeredHeroScene: boolean;
    },
  ): void {
    const nowSec = this.clock.now();
    const dt = this.clock.delta();

    if (this.activeVoice && nowSec > this.activeVoice.startedAtSec + this.activeVoice.durationSec + 0.2) {
      this.activeVoice = null;
    }

    if (this.currentSubtitle && nowSec > this.currentSubtitle.untilSec) {
      this.currentSubtitle = null;
      this.onSubtitleChange?.(null, null);
      this.onSpeakerTalking?.(null);
    }

    const isWindowMode = Boolean(windowObservation?.hasWindows);
    const windowFocusZone =
      isWindowMode && windowObservation?.heroSceneActive
        ? windowObservation.observedZoneId
        : null;

    // 1. Compute Focus-Zone Mix from Proximity (< 3.5 m) + Camera Gaze Direction
    //    (or directly from the courtyard zone framed through the open house window in DEC-017)
    _camForward.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    const focusMix = computeFocusMixState({
      playerX: playerPos.x,
      playerZ: playerPos.z,
      camForwardX: _camForward.x,
      camForwardZ: _camForward.z,
      zones: this.focusZones,
      activeInterviewZoneId: this.activeInterview
        ? this.activeInterviewZoneId
        : windowFocusZone,
    });
    this.currentFocusState = focusMix;

    // 2. Smoothly apply 4-bus mixer gains (Ambient ducks ~6 dB when focused, Dialog lifts slightly;
    //    inside the house, outdoor ambience naturally softens when turned away from the open window)
    const clarityScale = isWindowMode
      ? 0.36 + 0.64 * Math.max(0, Math.min(1, windowObservation?.windowClarity ?? 1))
      : 1.0;
    const dampLambda = 4.2;
    this.buses.ambient.gain.value = THREE.MathUtils.damp(
      this.buses.ambient.gain.value,
      focusMix.ambientBusMultiplier * clarityScale,
      dampLambda,
      dt,
    );
    this.buses.dialog.gain.value = THREE.MathUtils.damp(
      this.buses.dialog.gain.value,
      focusMix.dialogBusMultiplier * (isWindowMode ? 0.55 + 0.55 * (windowObservation?.windowClarity ?? 1) : 1.0),
      dampLambda,
      dt,
    );

    // 3. Apply per-emitter focus highlight / ducking (preserving spilled water pitcher trickle!)
    for (const em of this.spatialEmitters) {
      if (em.bus !== 'zones') continue;
      let targetMult = 1.0;
      if (em.zoneId && focusMix.zoneMultipliers[em.zoneId] !== undefined) {
        targetMult = focusMix.zoneMultipliers[em.zoneId];
      } else if (focusMix.focusStrength > 0.05) {
        targetMult = focusMix.ambientBusMultiplier;
      }

      // Guarantee persistent water trickle stays un-ducked & clear when focusing WaterTrough
      if (em.preserveInZoneFocus && focusMix.focusedZoneId === em.zoneId) {
        targetMult = Math.max(1.0, targetMult);
      }

      em.gainNode.gain.value = THREE.MathUtils.damp(
        em.gainNode.gain.value,
        targetMult * clarityScale,
        dampLambda,
        dt,
      );
    }

    if (!this.initialized || !this.manifest) return;
    if (this.demoModeActive || this.activeInterview || !allowOverhear) return;

    // 4. Passive Overhearing — either by window gaze (DEC-017) or courtyard proximity
    let closestZone: (typeof OVERHEAR_ZONES)[0] | null = null;

    if (isWindowMode && windowObservation) {
      if (windowObservation.justTriggeredHeroScene) {
        // Automatically launch the dramatic WaterTrough conversation from line 0 on arrival!
        this.stopAllZoneVoices();
        this.overhearCursor.set('WaterTrough', 0);
        this.overhearCooldowns.set('WaterTrough', 0);
        closestZone = OVERHEAR_ZONES.find((oz) => oz.zone === 'WaterTrough') ?? null;
      } else if (windowObservation.observedZoneId && windowObservation.heroSceneActive) {
        // Hold back distracting courtyard overhear subtitles until the hero arrival completes,
        // then seamlessly eavesdrop on whichever zone the player frames through the open window
        closestZone =
          OVERHEAR_ZONES.find((oz) => oz.zone === windowObservation.observedZoneId) ?? null;
      }
    } else {
      let closestDist = Infinity;
      for (const oz of OVERHEAR_ZONES) {
        const d = playerPos.distanceTo(oz.center);
        if (d < oz.triggerRadius && d < closestDist) {
          closestDist = d;
          closestZone = oz;
        }
      }
    }

    // Clear stale overhear subtitle & voice immediately when leaving the active zone or entering another zone
    if (this.currentSubtitle?.isOverhear) {
      const subZone = this.currentSubtitle.zone;
      const switchedZone = closestZone !== null && subZone !== null && closestZone.zone !== subZone;
      let leftActiveZone = false;
      if (!closestZone) {
        if (isWindowMode) {
          // Gently let the active line finish if player briefly shifts gaze, unless turned completely away
          leftActiveZone = (windowObservation?.windowClarity ?? 1) < 0.36;
        } else {
          const activeZoneDef = OVERHEAR_ZONES.find((oz) => oz.zone === subZone);
          if (!activeZoneDef || playerPos.distanceTo(activeZoneDef.center) > activeZoneDef.triggerRadius + 0.55) {
            leftActiveZone = true;
          }
        }
      }
      if (switchedZone || leftActiveZone) {
        this.stopAllZoneVoices();
      }
    }

    if (!closestZone) {
      return;
    }

    if (this.currentSubtitle) return;

    const nextAllowedSec = this.overhearCooldowns.get(closestZone.zone) ?? 0;
    if (nowSec < nextAllowedSec) return;

    const inkLines = this.inkOverhearLines.get(closestZone.zone);
    if (inkLines && inkLines.length > 0) {
      const idx = this.overhearCursor.get(closestZone.zone) ?? 0;
      const line = inkLines[idx % inkLines.length];
      this.overhearCursor.set(closestZone.zone, idx + 1);
      const entry = line.audioId ? this.manifest.lines[line.audioId] : undefined;
      const durSec = entry ? entry.duration : Math.max(3.2, line.text.length * 0.055);
      const beatPause =
        isWindowMode && closestZone.zone === 'WaterTrough' ? 0.65 : closestZone.pauseBetweenSec;
      this.overhearCooldowns.set(closestZone.zone, nowSec + durSec + beatPause);
      this.onOverhearLine?.(line);
      void this.playVoiceLine(line.audioId, {
        fallbackSpeakerId: line.speakerId,
        fallbackSpeakerLabel: line.speakerLabel,
        fallbackText: line.text,
        fallbackZone: closestZone.zone,
        fallbackDurationSec: durSec,
        volume: isWindowMode ? 1.18 : 1.05,
        isOverhear: true,
      }).catch((err) => {
        console.warn('[Soundscape] Overhear Ink voice failed:', err);
      });
      return;
    }

    const idx = this.overhearCursor.get(closestZone.zone) ?? 0;
    const vid = closestZone.voiceIds[idx % closestZone.voiceIds.length];
    this.overhearCursor.set(closestZone.zone, idx + 1);

    const entry = this.manifest.lines[vid];
    const durSec = entry ? entry.duration : 6.0;
    this.overhearCooldowns.set(closestZone.zone, nowSec + durSec + closestZone.pauseBetweenSec);
    void this.playVoiceLine(vid, { isOverhear: true, fallbackZone: closestZone.zone }).catch(
      (err) => {
        console.warn('[Soundscape] Overhear voice failed:', err);
      },
    );
  }

  public dispose(): void {
    this.disposed = true;
    for (const cleanup of this.iosUnlockCleanup) {
      cleanup();
    }
    this.iosUnlockCleanup = [];
    this.stopAllZoneVoices();

    const safeDisconnect = (node?: { disconnect?: () => void } | null): void => {
      try {
        node?.disconnect?.();
      } catch {
        // Node may already be disconnected
      }
    };

    if (this.footstepAudio) {
      if (this.footstepAudio.isPlaying) {
        this.footstepAudio.stop();
      }
      safeDisconnect(this.footstepAudio.gain);
      this.footstepAudio = undefined;
    }
    this.footstepBuffer = undefined;

    for (const em of this.spatialEmitters) {
      if (em.audio.isPlaying) em.audio.stop();
      safeDisconnect(em.audio.gain);
      safeDisconnect(em.gainNode);
      em.anchor?.parent?.remove(em.anchor);
    }
    this.spatialEmitters = [];

    for (const zn of this.zoneNodes.values()) {
      safeDisconnect(zn.voiceSpeaker.gain);
      zn.anchor.parent?.remove(zn.anchor);
    }
    this.zoneNodes.clear();

    safeDisconnect(this.buses.ambient);
    safeDisconnect(this.buses.zones);
    safeDisconnect(this.buses.dialog);
    safeDisconnect(this.buses.ui);
    safeDisconnect(this.masterBus);
    safeDisconnect(this.listener.gain);
    safeDisconnect(this.recordDestination);

    this.camera.remove(this.listener);
    this.bufferCache.clear();
    this.overhearCooldowns.clear();
    this.overhearCursor.clear();
    this.inkOverhearLines.clear();
    this.lipsyncCache.clear();
  }
}
