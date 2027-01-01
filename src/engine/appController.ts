/**
 * Vanilla-TS Engine & Game Loop Controller (Bibel §2, DEC-002)
 *
 * Strictly zero React imports. Mounts onto a dedicated `<canvas>` element,
 * orchestrates EngineClock, SeededRng, EngineRenderer, SceneRuntime, NavigationSystem,
 * PlayerController, DialogRuntime (inkjs), NpcBehaviorSystem (FSMs), NpcSystem
 * (Rhubarb lipsync + seeded blinks + emotion brows + post-animation Look-At),
 * CourtyardSoundscape (4-bus spatial focus mixer), InteractionController, DemoDirector,
 * and StoryCamRecorder, and emits clean state callbacks to the UI layer.
 */

import * as THREE from 'three';
import { EngineClock, SeededRng } from './clock';
import {
  checkGraphicsSupport,
  EngineRenderer,
  type ActiveBackend,
} from './renderer';
import {
  detectDeviceQualityTier,
  QUALITY_PRESETS,
  RuntimeFpsRegulator,
} from './quality';
import { SceneRuntime } from './sceneRuntime';
import type { AssetLoadProgress } from './assetLoader';
import type { QualityTier, SceneManifest } from './sceneManifest';
import type { LodSummary } from './lodManager';
import { NavigationSystem } from '../game/navigation';
import { PlayerController, type GyroStatus } from '../game/player';
import { NpcSystem } from '../game/npc';
import { NpcBehaviorSystem, type BehaviorDirective } from '../game/npcBehavior';
import { DialogRuntime, type DialogChoice, type DialogLine } from '../game/dialogRuntime';
import {
  InteractionController,
  type ActiveDialogueState,
} from '../game/interaction';
import type { LipsyncData } from '../game/lipsync';
import { CourtyardSoundscape } from '../game/soundscape';
import { DemoDirector } from '../game/demoDirector';
import {
  WindowObservationDirector,
  type CourtyardZoneTarget,
  type WindowPortal,
} from '../game/windowObservation';
import {
  StoryCamRecorder,
  type RawRecordingResult,
} from '../media/storyRecorder';
import { INTERACTIVE_NPCS } from '../data/dialogues';
import type { NpcConfig } from '../types';

export interface DebugTelemetry {
  fps: number;
  drawCalls: number;
  triangles: number;
  visibleMeshes: number;
  tier: QualityTier;
  manualOverride: boolean;
  dpr: number;
  backend: ActiveBackend;
  isWebGPU: boolean;
  isSoftwareGl: boolean;
  hasNavMesh: boolean;
  lodSummary: LodSummary;
}

export interface EngineUiBridge {
  onLoadProgress: (progress: AssetLoadProgress) => void;
  onSceneReady: (manifest: SceneManifest, initialTier: QualityTier, backend: ActiveBackend) => void;
  onFatalError: (title: string, message: string, kind: 'graphics' | 'load') => void;
  onGyroStatusChange: (status: GyroStatus) => void;
  onPointerLockChange: (locked: boolean) => void;
  onFocusedNpcChange: (npc: NpcConfig | null) => void;
  onDialogueChange: (dialogue: ActiveDialogueState | null) => void;
  onSubtitleChange: (speaker: string | null, text: string | null) => void;
  onDemoVisualsChange: (
    stickerTop: string | null,
    endCardText: string | null,
    progress?: number,
  ) => void;
  onDemoComplete: () => void;
  onRecordingProgress: (elapsedSec: number, ratio: number) => void;
  onRecordingFinished: (result: RawRecordingResult) => void;
  onRecordingError?: (message: string) => void;
  onDebugTelemetry: (telemetry: DebugTelemetry) => void;
  onQualityTierChange: (tier: QualityTier, manualOverride: boolean) => void;
}

/** Walking beyond 3.75 m (or > 3.05 m while turned away) politely ends the active dialogue. */
const DIALOGUE_WALK_AWAY_DISTANCE_M = 3.75;
const DIALOGUE_TURN_AWAY_DISTANCE_M = 3.05;

const _camWorldPos = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _shadowFocusPos = new THREE.Vector3();
const _npcWorldPos = new THREE.Vector3();
const _messengerArrivePos = new THREE.Vector3();

export class EngineAppController {
  public readonly clock: EngineClock;
  public readonly rng: SeededRng;

  private renderer: EngineRenderer;
  private camera: THREE.PerspectiveCamera;
  private runtime: SceneRuntime;
  private navigation: NavigationSystem;
  private soundscape: CourtyardSoundscape;
  private player: PlayerController;
  private dialogRuntime: DialogRuntime;
  private npcBehavior: NpcBehaviorSystem;
  private npcSystem: NpcSystem;
  private interaction: InteractionController;
  private demo: DemoDirector;
  private windowDirector = new WindowObservationDirector();
  private courtyardZoneTargets: CourtyardZoneTarget[] = [];
  private recorder: StoryCamRecorder;
  private fpsRegulator: RuntimeFpsRegulator;

  private zoomLevel: 1 | 2 = 1;
  private baseFov = 62;
  private focusedNpc: NpcConfig | null = null;
  private activeTalkingSpeaker: string | null = null;
  private activeLineDirective: DialogLine | null = null;
  private behaviorDirectiveMap = new Map<string, BehaviorDirective>();
  private currentSub: { speaker: string | null; text: string | null } = {
    speaker: null,
    text: null,
  };

  private debugEnabled = false;
  private headlessCaptureMode = false;
  private demoLipsyncMap = new Map<string, LipsyncData>();
  private loopHandle: number | null = null;
  private disposed = false;
  private lastTelemetryPushSec = -1;
  private lastFocusedNpcId: string | null = null;
  private currentSceneId = 'hof-am-brunnen';

  private readonly onResizeBound: () => void;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly bridge: EngineUiBridge,
    options?: {
      sceneId?: string;
      seed?: number;
      debug?: boolean;
      forceWebGLRenderer?: boolean;
    },
  ) {
    const params =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : new URLSearchParams();

    this.currentSceneId = options?.sceneId ?? params.get('scene') ?? 'hof-am-brunnen';
    this.debugEnabled = options?.debug ?? params.get('debug') === '1';

    this.clock = new EngineClock({ mode: 'realtime', maxDeltaSec: 0.05 });
    this.rng = new SeededRng(options?.seed ?? 0x08142027);

    this.renderer = new EngineRenderer({
      canvas: this.canvas,
      forceWebGLRenderer: options?.forceWebGLRenderer,
      preserveDrawingBuffer: true,
      antialias: true,
    });

    this.camera = new THREE.PerspectiveCamera(
      this.baseFov,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      260,
    );

    this.runtime = new SceneRuntime(this.renderer, this.clock, this.rng);
    this.navigation = new NavigationSystem();
    this.fpsRegulator = new RuntimeFpsRegulator('medium', window.devicePixelRatio || 1);

    this.soundscape = new CourtyardSoundscape(this.camera, this.clock, this.rng);
    this.soundscape.setCallbacks(
      (speaker, text) => {
        this.currentSub = { speaker, text };
        this.bridge.onSubtitleChange(speaker, text);
      },
      (speakerId) => {
        this.activeTalkingSpeaker = speakerId;
        if (!speakerId && !this.interaction.activeDialogue) {
          this.activeLineDirective = null;
        }
      },
      (overhearLine) => {
        if (!this.interaction.activeDialogue) {
          this.activeLineDirective = overhearLine;
          if (overhearLine.speakerId && overhearLine.animClip) {
            this.runtime.playCharacterClip(overhearLine.speakerId, overhearLine.animClip);
          }
        }
      },
    );

    this.player = new PlayerController(
      this.camera,
      this.runtime.scene,
      this.canvas,
      this.navigation,
      this.clock,
      {
        onFootstep: () => this.soundscape.playFootstep(),
        onGyroStatusChange: (st) => this.bridge.onGyroStatusChange(st),
        onPointerLockChange: (locked) => this.bridge.onPointerLockChange(locked),
      },
    );
    this.player.controlsLocked = true;

    this.dialogRuntime = new DialogRuntime();
    this.npcBehavior = new NpcBehaviorSystem(
      this.clock,
      this.rng,
      this.navigation,
      (id, x, z) => this.runtime.lighting.updateBlobShadowPosition(id, x, z),
    );
    this.npcSystem = new NpcSystem(this.clock, this.rng);

    this.interaction = new InteractionController(
      this.soundscape,
      this.dialogRuntime,
      this.clock,
      (dlg) => {
        this.bridge.onDialogueChange(dlg);
      },
      (line) => {
        this.activeLineDirective = line;
        if (line?.speakerId && line.animClip) {
          this.runtime.playCharacterClip(line.speakerId, line.animClip);
        }
      },
    );

    this.demo = new DemoDirector(this.camera, this.soundscape, this.clock, () => {
      this.runtime.setBackgroundUpgradeDeferred(false);
      this.bridge.onDemoVisualsChange(null, null, 0);
      this.bridge.onSubtitleChange(null, null);
      this.bridge.onDemoComplete();
    });

    this.recorder = new StoryCamRecorder(
      this.canvas,
      this.soundscape.recordDestination,
      this.clock,
      () => this.soundscape.recordedSubtitleCues,
      () => ({
        pos: [this.camera.position.x, this.camera.position.y, this.camera.position.z],
        quat: [
          this.camera.quaternion.x,
          this.camera.quaternion.y,
          this.camera.quaternion.z,
          this.camera.quaternion.w,
        ],
        fov: this.camera.fov,
      }),
      () => this.rng.getSeed(),
    );
    this.recorder.setCallbacks(
      (elapsed, ratio) => this.bridge.onRecordingProgress(elapsed, ratio),
      (res) => {
        this.runtime.setBackgroundUpgradeDeferred(false);
        this.soundscape.setRecordingState(false);
        this.bridge.onRecordingFinished(res);
      },
      (err) => {
        this.runtime.setBackgroundUpgradeDeferred(false);
        this.soundscape.setRecordingState(false);
        this.bridge.onRecordingError?.(err.message);
      },
    );

    this.runtime.setOnEnvironmentUpgraded((upgradedManifest) => {
      if (this.disposed) return;
      void this.bindSceneNavigationAndNpcs(upgradedManifest).catch((err) => {
        console.warn('[EngineAppController] Failed to re-bind systems after tier upgrade:', err);
      });
    });

    this.onResizeBound = () => this.onResize();
    window.addEventListener('resize', this.onResizeBound);

    this.installDebugHooks();
  }

  public async init(): Promise<void> {
    // 1. Verify WebGPU / WebGL2 availability before renderer creation
    const support = checkGraphicsSupport();
    if (!support.supported) {
      this.bridge.onFatalError(
        '3D-Grafik nicht verfügbar',
        support.reason ??
          'Dein Browser unterstützt weder WebGPU noch WebGL 2. Bitte aktiviere Hardwarebeschleunigung oder nutze einen aktuellen Browser.',
        'graphics',
      );
      return;
    }

    try {
      this.bridge.onLoadProgress({
        phase: 'manifest',
        percent: 4,
        loadedBytes: 0,
        totalBytes: 0,
        message: 'Initialisiere 3D-Engine…',
      });

      await this.renderer.init();
      if (this.disposed) return;

      const urlParams = new URLSearchParams(window.location.search);
      const isDemoCapture = urlParams.get('captureDemo') === '1';
      const forcedTierParam = urlParams.get('tier');
      const tierDecision = await detectDeviceQualityTier(this.renderer.isSoftwareGl);
      if (this.disposed) return;

      const effectiveTier: QualityTier =
        forcedTierParam === 'low' || forcedTierParam === 'medium' || forcedTierParam === 'high'
          ? forcedTierParam
          : isDemoCapture
            ? 'high'
            : tierDecision.tier;

      this.fpsRegulator = new RuntimeFpsRegulator(
        effectiveTier,
        window.devicePixelRatio || 1,
      );
      const regState = this.fpsRegulator.getState();
      this.renderer.setPixelRatio(isDemoCapture ? 1 : regState.dpr);
      this.onResize();

      // Defer heavy background High-tier GLB/KTX2 decode while user is on the Start screen
      // so launching the 22 s live Demo-Clip never stalls mid-playback on low-end / 4x-throttled CPUs.
      // Released immediately upon entering Free Play (`startFreePlay`) or completing the Demo-Clip.
      if (!isDemoCapture && urlParams.get('autostart') !== '1') {
        this.runtime.setBackgroundUpgradeDeferred(true);
      }

      // 2. Load scene strictly via scene.json
      const manifest = await this.runtime.loadScene(
        this.currentSceneId,
        effectiveTier,
        (prog) => {
          if (!this.disposed) this.bridge.onLoadProgress(prog);
        },
      );
      if (this.disposed) return;

      // 3 & 4. Build Recast NavMesh + three-mesh-bvh colliders & bind NPCs
      await this.bindSceneNavigationAndNpcs(manifest);
      if (this.disposed) return;

      const spawn = this.runtime.getPlayerSpawnTransform();
      this.player.setSpawn(spawn.position, spawn.yaw, spawn.eyeHeight, spawn.floorY);

      // 5. Preload Ink dialog.json (when configured) + voices & ambient manifests
      this.bridge.onLoadProgress({
        phase: 'audio',
        percent: 94,
        loadedBytes: 0,
        totalBytes: 0,
        message: 'Lade Dialoge, Stimmen & Hofklang…',
      });

      const [inkLoaded] = await Promise.all([
        this.dialogRuntime.loadFromManifest(manifest),
        this.demo.loadFromManifest(manifest),
        this.soundscape
          .preloadManifest(manifest, {
            audioNodes: this.runtime.nodes.audioNodes,
            pois: this.runtime.nodes.pois,
            scene: this.runtime.scene,
          })
          .catch((err) => {
            console.warn('[EngineAppController] Audio manifest preload warning:', err);
          }),
      ]);
      if (this.disposed) return;

      this.demo.bindSceneMarkers({
        cams: this.runtime.nodes.cams,
        pois: this.runtime.nodes.pois,
        scene: this.runtime.environmentRoot,
      });

      if (inkLoaded) {
        for (const z of manifest.zones) {
          const lines = this.dialogRuntime.readOverhearLines(z.id);
          if (lines.length > 0) {
            this.soundscape.setInkOverhearLines(z.id, lines);
          }
        }
      }

      this.bridge.onGyroStatusChange(this.player.getGyroStatus());
      this.bridge.onQualityTierChange(tierDecision.tier, false);
      this.bridge.onSceneReady(manifest, tierDecision.tier, this.renderer.getBackend());

      const params = new URLSearchParams(window.location.search);
      if (params.get('captureDemo') === '1') {
        await this.enterHeadlessDemoCaptureMode();
        return;
      }

      // Render one immediate clean frame & start paced loop
      this.clock.step(0);
      this.tickFrame();
      this.scheduleNextFrame();
    } catch (err) {
      if (this.disposed) return;
      const msg =
        err instanceof Error
          ? err.message
          : 'Die 3D-Szene konnte nicht geladen werden.';
      console.error('[EngineAppController] Init error:', err);
      this.bridge.onFatalError('Szene konnte nicht geladen werden', msg, 'load');
    }
  }

  public startFreePlay(): void {
    this.demo.stopLive();
    this.runtime.setBackgroundUpgradeDeferred(false);
    this.bridge.onDemoVisualsChange(null, null, 0);
    this.camera.fov = this.zoomLevel === 2 ? 34 : this.baseFov;
    this.camera.updateProjectionMatrix();
    this.player.controlsLocked = false;
    this.player.focusForKeyboard();
    void this.soundscape.unlockAndStartAmbient(this.runtime.scene).catch((err) => {
      console.warn('[EngineAppController] Ambient audio unlock failed:', err);
    });
  }

  public pauseForMenu(): void {
    this.player.exitPointerLock();
    this.demo.stopLive();
    this.runtime.setBackgroundUpgradeDeferred(false);
    this.interaction.closeDialogue();
    this.bridge.onDemoVisualsChange(null, null, 0);
    this.player.controlsLocked = true;
  }

  public startDemoClip(): void {
    this.player.exitPointerLock();
    this.interaction.closeDialogue();
    this.player.controlsLocked = true;
    this.runtime.setBackgroundUpgradeDeferred(true);
    this.snapMessengerToWaterTroughForDemo();
    this.demo.startLive();
    void this.soundscape.unlockAndStartAmbient(this.runtime.scene).catch(() => {});
  }

  private snapMessengerToWaterTroughForDemo(): void {
    const messengerNode = this.runtime.nodes.characters.get('NPC_Messenger');
    const messengerPoi = this.runtime.nodes.pois.get('POI_Messenger');
    if (messengerNode && messengerPoi) {
      const wp = new THREE.Vector3();
      messengerPoi.getWorldPosition(wp);
      messengerNode.position.copy(wp);
      messengerNode.quaternion.copy(messengerPoi.quaternion);
      this.runtime.lighting.updateBlobShadowPosition('NPC_Messenger', wp.x, wp.z);
    }
  }

  public setZoom(level: 1 | 2): void {
    this.zoomLevel = level;
    if (!this.demo.isRunning) {
      this.camera.fov = level === 2 ? 34 : this.baseFov;
      this.camera.updateProjectionMatrix();
    }
  }

  public toggleMute(): boolean {
    return this.soundscape.toggleMute();
  }

  public setReduceMotion(enabled: boolean): void {
    this.player.reduceMotion = enabled;
  }

  public setQualityTier(tier: QualityTier | 'auto'): void {
    if (tier === 'auto') {
      const st = this.fpsRegulator.setManualTier(null);
      this.applyRegulatorState(st);
      this.bridge.onQualityTierChange(st.tier, false);
      return;
    }
    const st = this.fpsRegulator.setManualTier(tier);
    this.applyRegulatorState(st);
    this.bridge.onQualityTierChange(st.tier, true);
  }

  public hasGyroApi(): boolean {
    return this.player.hasGyroApi();
  }

  public needsIosGyroPrompt(): boolean {
    return this.player.needsIosGyroPrompt();
  }

  public requestGyroPermission(): Promise<GyroStatus> {
    return this.player.requestGyroscopePermission();
  }

  public setGyroEnabled(enabled: boolean): Promise<GyroStatus> {
    return this.player.setGyroEnabled(enabled);
  }

  public recenterGyro(): void {
    this.player.recenterGyro();
  }

  public declineGyroPermission(): void {
    this.player.declineGyroscope();
  }

  public togglePointerLock(): void {
    this.player.togglePointerLock();
  }

  public exitPointerLock(): void {
    this.player.exitPointerLock();
  }

  public focusCanvas(): void {
    this.player.focusForKeyboard();
  }

  public openFocusedNpcDialogue(): void {
    if (this.focusedNpc) {
      this.player.exitPointerLock();
      this.interaction.openInterview(this.focusedNpc);
      this.focusedNpc = null;
      this.lastFocusedNpcId = null;
      this.bridge.onFocusedNpcChange(null);
    }
  }

  public selectDialogueChoice(choice: DialogChoice): void {
    this.interaction.selectChoice(choice);
  }

  public closeDialogue(): void {
    this.interaction.closeDialogue();
  }

  public async toggleRecording(): Promise<boolean> {
    await this.soundscape.unlockAndStartAmbient(this.runtime.scene).catch(() => {});
    if (this.recorder.isRecording) {
      this.recorder.stop();
      return false;
    }
    this.runtime.setBackgroundUpgradeDeferred(true);
    this.soundscape.setRecordingState(true);
    try {
      this.recorder.start();
      return true;
    } catch (err) {
      this.runtime.setBackgroundUpgradeDeferred(false);
      this.soundscape.setRecordingState(false);
      throw err;
    }
  }

  private async bindSceneNavigationAndNpcs(manifest: SceneManifest): Promise<void> {
    await this.navigation.buildFromScene({
      navMeshes: this.runtime.nodes.navMeshes,
      colMeshes: this.runtime.nodes.colMeshes,
      envRoot: this.runtime.environmentRoot,
      isLegacy: manifest.legacy,
      sceneId: manifest.id,
      navigation: manifest.navigation,
    });
    if (this.disposed) return;

    if (this.runtime.environmentRoot) {
      this.npcBehavior.bindActors(this.runtime.nodes.characters);
      this.npcSystem.bindFromScene(
        this.runtime.environmentRoot,
        INTERACTIVE_NPCS,
        this.runtime.nodes.characters,
      );

      // Register stationary human NPCs on the same floor level as >= 0.85 m collision circles
      // so camera never clips into sleeves/torsos without creating phantom columns from downstairs courtyard NPCs
      const stationaryNpcCircles: Array<{ x: number; z: number; r: number }> = [];
      for (const [id, root] of this.runtime.nodes.characters.entries()) {
        if (id.startsWith('ANIMAL_') || id.startsWith('NPC_Passerby')) continue;
        root.getWorldPosition(_npcWorldPos);
        if (Math.abs(_npcWorldPos.y - this.navigation.floorY) > 1.5) continue;
        stationaryNpcCircles.push({
          x: _npcWorldPos.x,
          z: _npcWorldPos.z,
          r: 0.85,
        });
      }
      this.navigation.setDynamicNpcObstacles(stationaryNpcCircles);

      // Discover indoor courtyard-facing window portals (`POI_Window_*`) for DEC-017 observation mode
      const portals: WindowPortal[] = [];
      for (const [poiName, poiObj] of this.runtime.nodes.pois.entries()) {
        if (!poiName.startsWith('POI_Window_')) continue;
        const wp = new THREE.Vector3();
        poiObj.getWorldPosition(wp);
        portals.push({
          id: poiName,
          position: wp,
          // Courtyard lies North (-Z in Three.js) of the South Aliyah windows
          outwardNormal: new THREE.Vector3(0, 0, -1),
          halfWidth: poiName.includes('Main') ? 1.45 : 0.65,
        });
      }

      let entrancePos: THREE.Vector3 | null = null;
      const entranceNode = this.runtime.nodes.pois.get('POI_Messenger_Entrance');
      if (entranceNode) {
        entrancePos = new THREE.Vector3();
        entranceNode.getWorldPosition(entrancePos);
      }

      let messengerTargetPos: THREE.Vector3 | null = null;
      const messengerTargetNode = this.runtime.nodes.pois.get('POI_Messenger');
      if (messengerTargetNode) {
        messengerTargetPos = new THREE.Vector3();
        messengerTargetNode.getWorldPosition(messengerTargetPos);
      }

      this.windowDirector.configure({
        portals,
        messengerEntrancePos: entrancePos,
        messengerTargetPos,
      });

      // Cache 3D world positions of courtyard acoustic zones for gaze-through-window focus
      this.courtyardZoneTargets = [];
      for (const z of manifest.zones) {
        const poiObj = this.runtime.nodes.pois.get(z.poi);
        if (!poiObj) continue;
        const wp = new THREE.Vector3();
        poiObj.getWorldPosition(wp);
        this.courtyardZoneTargets.push({
          id: z.id,
          x: wp.x,
          y: wp.y + 0.9,
          z: wp.z,
        });
      }
    }
  }

  public setDebugEnabled(enabled: boolean): void {
    this.debugEnabled = enabled;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.loopHandle !== null) {
      cancelAnimationFrame(this.loopHandle);
      clearTimeout(this.loopHandle);
      this.loopHandle = null;
    }
    window.removeEventListener('resize', this.onResizeBound);
    this.recorder.stop();
    this.soundscape.dispose();
    this.player.dispose();
    this.navigation.dispose();
    this.npcBehavior.clear();
    this.npcSystem.clear();
    this.runtime.dispose();
    this.renderer.dispose();
  }

  private lastAppliedShadowMode: string | null = null;

  private applyRegulatorState(state: ReturnType<RuntimeFpsRegulator['getState']>): void {
    this.renderer.setPixelRatio(state.dpr);
    const preset = QUALITY_PRESETS[state.tier];
    if (this.lastAppliedShadowMode !== state.shadowMode) {
      this.lastAppliedShadowMode = state.shadowMode;
      this.runtime.applyQualityPreset({
        ...preset,
        shadowMode: state.shadowMode,
        postMode: state.postMode,
      });
    } else {
      this.runtime.lodManager.setTier(preset.tier);
    }
  }

  private onResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);

    const isWidescreen = w >= h;
    this.baseFov = isWidescreen ? 54 : 64;
    if (!this.demo.isRunning) {
      this.camera.fov = this.zoomLevel === 2 ? 34 : this.baseFov;
    }
    this.camera.updateProjectionMatrix();
  }

  private scheduleNextFrame(): void {
    if (this.disposed || this.headlessCaptureMode) return;
    if (this.renderer.isSoftwareGl) {
      this.loopHandle = this.renderer.afterDraw(() => {
        if (this.disposed) return;
        this.clock.step();
        this.tickFrame();
        this.scheduleNextFrame();
      }, 80);
    } else {
      this.loopHandle = requestAnimationFrame(() => {
        if (this.disposed) return;
        this.clock.step();
        this.tickFrame();
        this.scheduleNextFrame();
      });
    }
  }

  private tickFrame(): void {
    const dt = this.clock.delta();
    const nowSec = this.clock.now();

    // Feed runtime FPS regulator during free play only (never trigger mid-demo or
    // mid-recording shadow-mode toggles that force WebGPU WGSL shader pipeline recompiles)
    if (!this.demo.isRunning && !this.recorder.isRecording) {
      const fpsAdj = this.fpsRegulator.sampleFrame(dt);
      if (fpsAdj.changed) {
        this.applyRegulatorState(fpsAdj.state);
        this.bridge.onQualityTierChange(fpsAdj.state.tier, fpsAdj.state.manualOverride);
      }
    }

    let demoMessengerBlend = 0;
    let demoListenerBlend = 0;

    // 1. Update Demo or Live Player + NPC Behavior FSMs + Interaction + Audio
    if (this.demo.isRunning) {
      const st = this.demo.updateLive();
      if (st) {
        demoMessengerBlend = st.messengerLookAtCam;
        demoListenerBlend = st.listenerLookAtCam;
        if (st.activeCue?.speakerId && st.activeCue.animClip) {
          this.runtime.playCharacterClip(st.activeCue.speakerId, st.activeCue.animClip);
        }
        this.bridge.onDemoVisualsChange(st.stickerTop, st.endCardText, st.progress);
        if (
          this.currentSub.speaker !== (st.subtitle?.speaker ?? null) ||
          this.currentSub.text !== (st.subtitle?.text ?? null)
        ) {
          this.currentSub = {
            speaker: st.subtitle?.speaker ?? null,
            text: st.subtitle?.text ?? null,
          };
          this.bridge.onSubtitleChange(this.currentSub.speaker, this.currentSub.text);
        }
      }
    } else {
      this.player.update();
      this.interaction.update();

      // Polite walk-away termination: leaving > 3.75 m (or > 3.05 m while facing away) ends active dialogue cleanly
      if (this.interaction.activeDialogue) {
        const activeNpcPos = this.interaction.activeDialogue.npc.position;
        const dx = activeNpcPos.x - this.player.position.x;
        const dz = activeNpcPos.z - this.player.position.z;
        const distToPartner = Math.hypot(dx, dz);
        let turnedAway = false;
        if (distToPartner > DIALOGUE_TURN_AWAY_DISTANCE_M) {
          _camForward.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
          const fLen = Math.hypot(_camForward.x, _camForward.z) || 1;
          const dot = (dx * _camForward.x + dz * _camForward.z) / (distToPartner * fLen);
          turnedAway = dot < -0.25;
        }
        if (distToPartner > DIALOGUE_WALK_AWAY_DISTANCE_M || turnedAway) {
          this.interaction.endPolitelyByWalkAway();
        }
      }

      // Evaluate indoor window-gaze observation & automatic courtyard scene trigger (DEC-017)
      _camForward.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
      const winObs = this.windowDirector.update({
        playerPos: this.camera.position,
        cameraForward: _camForward,
        courtyardZones: this.courtyardZoneTargets,
        dt,
        allowTrigger: !this.player.controlsLocked,
      });

      // Drive NPC_Messenger waiting/rushing entrance until she arrives at the WaterTrough
      if (winObs.hasWindows) {
        const messengerNode = this.runtime.nodes.characters.get('NPC_Messenger');
        if (messengerNode) {
          const pose = this.windowDirector.evaluateMessengerPose(_messengerArrivePos);
          if (pose) {
            messengerNode.position.set(_messengerArrivePos.x, 0, _messengerArrivePos.z);
            messengerNode.rotation.y = pose.yaw;
            this.runtime.lighting.updateBlobShadowPosition(
              'NPC_Messenger',
              _messengerArrivePos.x,
              _messengerArrivePos.z,
            );
            if (pose.isRunning) {
              this.runtime.playCharacterClip('NPC_Messenger', 'Messenger_Rush_In');
            }
          } else if (winObs.justTriggeredHeroScene) {
            const tp = this.windowDirector.getMessengerTargetPosition();
            messengerNode.position.set(tp.x, 0, tp.z);
            const listenerNode = this.runtime.nodes.characters.get('NPC_Listener');
            if (listenerNode) {
              messengerNode.rotation.y = Math.atan2(
                listenerNode.position.x - tp.x,
                listenerNode.position.z - tp.z,
              );
            }
            this.runtime.lighting.updateBlobShadowPosition('NPC_Messenger', tp.x, tp.z);
            this.runtime.playCharacterClip('NPC_Messenger', 'Messenger_Talk_Urgent_01');
          }
        }
      }

      this.soundscape.update(
        this.player.position,
        !this.player.controlsLocked,
        winObs.hasWindows
          ? {
              hasWindows: true,
              windowClarity: winObs.windowClarity,
              observedZoneId: winObs.observedCourtyardZoneId,
              heroSceneActive: winObs.phase === 'courtyard_scene_active',
              justTriggeredHeroScene: winObs.justTriggeredHeroScene,
            }
          : undefined,
      );
    }

    // 2. Update NPC & Animal Finite-State Machines (Tempo-Kontrastprinzip)
    this.npcBehavior.update({
      playerPos: this.player.position,
      activeDialogueNpcId: this.interaction.activeDialogue?.npc.id ?? null,
      activeDialogueZone: this.interaction.activeDialogue?.npc.zone ?? null,
      isDemoRunning: this.demo.isRunning,
    });

    this.behaviorDirectiveMap.clear();
    for (const dir of this.npcBehavior.getAllDirectives()) {
      this.behaviorDirectiveMap.set(dir.id, dir);
      // Drive clip switching from FSM unless an explicit dialog `# anim:` tag is currently active for that speaker
      if (
        dir.desiredClip &&
        !(this.activeLineDirective?.speakerId === dir.id && this.activeLineDirective.animClip)
      ) {
        this.runtime.playCharacterClip(dir.id, dir.desiredClip);
      }
    }

    // Sync moving NPC world positions (e.g. passersby) & detect focused NPC (< 3.5 m in central viewfinder)
    this.npcSystem.syncInteractivePositions(INTERACTIVE_NPCS);

    if (!this.demo.isRunning) {
      const nextFocus =
        this.player.controlsLocked || this.interaction.activeDialogue
          ? null
          : this.npcSystem.detectFocusedNpc(
              this.camera,
              this.player.position,
              INTERACTIVE_NPCS,
            );
      this.focusedNpc = nextFocus;
      const nextId = nextFocus?.id ?? null;
      if (nextId !== this.lastFocusedNpcId) {
        this.lastFocusedNpcId = nextId;
        this.bridge.onFocusedNpcChange(nextFocus);
      }
    }

    // 3. Update SceneRuntime FIRST (runs AnimationMixers, TSL water, particles, LODs, local shadow frustum)
    this.camera.getWorldPosition(_camWorldPos);
    this.npcSystem.getShadowFocusPosition(
      this.player.position,
      this.interaction.activeDialogue?.npc ?? null,
      _shadowFocusPos,
    );
    this.runtime.update(_camWorldPos, _shadowFocusPos);

    // 4. Apply Post-Animation Overrides AFTER AnimationMixer.update(dt):
    //    Rhubarb lipsync (60ms coarticulation) + seeded blinks + emotion brows + Head/Eye Look-At overlay!
    const activeVoice = this.soundscape.getActiveVoicePlayback();
    this.npcSystem.applyPostAnimationOverrides({
      camera: this.camera,
      activeTalkingSpeaker: this.activeTalkingSpeaker,
      speechLevel: this.soundscape.getActiveSpeechLevel(),
      activeLipsync: activeVoice
        ? {
            speakerId: activeVoice.speakerId,
            timeSec: Math.max(0, nowSec - activeVoice.startedAtSec),
            data: activeVoice.lipsync,
          }
        : null,
      activeLineDirective: this.activeLineDirective,
      activeDialogueNpc: this.interaction.activeDialogue?.npc ?? null,
      behaviorDirectives: this.behaviorDirectiveMap,
      isDemoRunning: this.demo.isRunning,
      demoMessengerBlend,
      demoListenerBlend,
    });

    // 5. Render frame (measure draw calls / tris when debug overlay is open or on telemetry cadence)
    const shouldMeasure = this.debugEnabled && nowSec - this.lastTelemetryPushSec >= 0.25;
    this.renderer.render(this.runtime.scene, this.camera, shouldMeasure);

    // Pump Story-Cam live recorder after frame render
    if (this.recorder.isRecording) {
      this.recorder.captureFrame();
    }

    // Push debug telemetry at <= 4 Hz so React never re-renders at 60 Hz
    if (shouldMeasure) {
      this.lastTelemetryPushSec = nowSec;
      const stats = this.renderer.getStats();
      const reg = this.fpsRegulator.getState();
      this.bridge.onDebugTelemetry({
        fps: Math.round(reg.smoothedFps),
        drawCalls: stats.drawCalls,
        triangles: stats.triangles,
        visibleMeshes: stats.visibleMeshes,
        tier: reg.tier,
        manualOverride: reg.manualOverride,
        dpr: reg.dpr,
        backend: stats.backend,
        isWebGPU: stats.isWebGPU,
        isSoftwareGl: stats.isSoftwareGl,
        hasNavMesh: this.navigation.hasRecastNavMesh(),
        lodSummary: this.runtime.lodManager.getSummary(),
      });
    }
  }

  private async enterHeadlessDemoCaptureMode(): Promise<void> {
    this.headlessCaptureMode = true;
    this.clock.setMode('fixed-step', 1 / 30);
    this.clock.reset(0);
    this.snapMessengerToWaterTroughForDemo();

    // Preload real Rhubarb lipsync JSONs for every Demo voice cue so offline MP4 capture has true viseme lip-sync
    this.demoLipsyncMap.clear();
    const manifest = this.runtime.manifest;
    const voiceLines = this.soundscape.manifest?.lines;
    if (manifest && voiceLines) {
      await Promise.all(
        this.demo.getVoiceCues().map(async (cue) => {
          const entry = voiceLines[cue.id];
          if (!entry?.file) return;
          try {
            const audioUrl = `/scenes/${manifest.id}/${entry.file.replace(/^\/+/, '')}`;
            const data = await this.soundscape.lipsyncCache.loadForAudioFile(cue.id, audioUrl);
            if (data) this.demoLipsyncMap.set(cue.id, data);
          } catch {
            // fallback handled gracefully
          }
        }),
      );
    }

    const win = window as unknown as Record<string, unknown>;
    win.__osternDemoStep = (tSec: number) => {
      this.clock.advanceTo(tSec);
      const st = this.demo.evaluateAt(tSec);
      this.demo.applyCameraState(st);

      // Keep background courtyard NPCs & animals alive deterministically during demo capture
      this.npcBehavior.update({
        playerPos: st.camPos,
        activeDialogueNpcId: null,
        activeDialogueZone: null,
        isDemoRunning: true,
      });
      this.behaviorDirectiveMap.clear();
      for (const dir of this.npcBehavior.getAllDirectives()) {
        this.behaviorDirectiveMap.set(dir.id, dir);
        if (dir.desiredClip && st.activeCue?.speakerId !== dir.id) {
          this.runtime.playCharacterClip(dir.id, dir.desiredClip, 0.15);
        }
      }
      if (st.activeCue?.speakerId && st.activeCue.animClip) {
        this.runtime.playCharacterClip(st.activeCue.speakerId, st.activeCue.animClip, 0.15);
      }

      const activeCue = st.activeCue;
      const lipsyncData = activeCue ? (this.demoLipsyncMap.get(activeCue.audioId) ?? null) : null;
      const synthLevel = activeCue
        ? 0.45 + 0.45 * Math.abs(Math.sin(tSec * 13.5) * Math.cos(tSec * 7.2))
        : 0;

      this.camera.getWorldPosition(_camWorldPos);
      this.npcSystem.getShadowFocusPosition(_camWorldPos, null, _shadowFocusPos);
      this.runtime.update(_camWorldPos, _shadowFocusPos);
      this.npcSystem.applyPostAnimationOverrides({
        camera: this.camera,
        activeTalkingSpeaker: activeCue?.speakerId ?? null,
        speechLevel: synthLevel,
        activeLipsync:
          activeCue && lipsyncData
            ? {
                speakerId: activeCue.speakerId,
                timeSec: activeCue.elapsedInCueSec,
                data: lipsyncData,
              }
            : null,
        activeLineDirective: activeCue
          ? {
              text: activeCue.text,
              speakerId: activeCue.speakerId,
              speakerLabel: activeCue.speakerLabel,
              audioId: activeCue.audioId,
              animClip: activeCue.animClip,
              lookTarget: activeCue.lookTarget,
              emotion: activeCue.emotion,
              tags: {
                speaker: activeCue.speakerId,
                audio: activeCue.audioId,
                anim: activeCue.animClip,
                look: activeCue.lookTarget,
                emotion: activeCue.emotion,
                rawTags: [],
              },
            }
          : null,
        activeDialogueNpc: null,
        behaviorDirectives: this.behaviorDirectiveMap,
        isDemoRunning: true,
        demoMessengerBlend: st.messengerLookAtCam,
        demoListenerBlend: st.listenerLookAtCam,
      });
      this.bridge.onDemoVisualsChange(st.stickerTop, st.endCardText, st.progress);
      this.bridge.onSubtitleChange(st.subtitle?.speaker ?? null, st.subtitle?.text ?? null);
      this.renderer.render(this.runtime.scene, this.camera, false);
    };
    win.__osternDemoReady = true;
  }

  private installDebugHooks(): void {
    if (typeof window === 'undefined') return;
    const win = window as unknown as Record<string, unknown>;
    win.__osternDebugSetPose = (x: number, z: number, yaw: number, pitch = -0.04) => {
      this.player.setPose(x, z, yaw, pitch);
    };
    win.__osternEngine = {
      getStats: () => {
        this.renderer.render(this.runtime.scene, this.camera, true);
        return this.renderer.getStats();
      },
      getBackend: () => this.renderer.getBackend(),
      getClockMode: () => this.clock.getMode(),
      getLodSummary: () => this.runtime.lodManager.getSummary(),
      getFocusMixState: () => this.soundscape.getFocusMixState(),
      getNpcDirectives: () => this.npcBehavior.getAllDirectives(),
    };
  }
}
