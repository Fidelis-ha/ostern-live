/**
 * Indoor Window Observation & Automatic Courtyard Scene Director (DEC-017)
 *
 * Pure, deterministic (`EngineClock`-driven, zero `Math.random()`, zero `performance.now()`)
 * state machine for scenes where the player moves exclusively inside an interior room
 * (e.g. 1st-century Jerusalem *Aliyah* upper room) and observes the courtyard through
 * open windows:
 *
 * 1. Evaluates player proximity & gaze alignment toward discovered `POI_Window_*` portals.
 * 2. Computes continuous `windowClarity` [0.26..1.0] for natural indoor-to-window acoustic
 *    openness (muffled warmth inside the room -> crisp clarity when looking out the window).
 * 3. Holds the hero courtyard entrance (`NPC_Messenger` rushing to `NPC_Listener` at the
 *    water trough) until the player genuinely looks out an open courtyard window, then
 *    triggers it AUTOMATICALLY with zero manual click required.
 * 4. Resolves which courtyard zone (`WaterTrough`, `CourtyardWell`, `CarpenterBench`,
 *    `GrainCorner`) the player is framing through the window so eavesdropping & focus
 *    ducking work naturally from the elevated interior viewpoint.
 */

import * as THREE from 'three';

export interface WindowPortal {
  id: string;
  position: THREE.Vector3;
  /** Horizontal unit vector pointing from the interior room OUT into the courtyard. */
  outwardNormal: THREE.Vector3;
  /** Approximate half-width of the window opening in meters (used for gaze cone tolerance). */
  halfWidth: number;
}

export interface CourtyardZoneTarget {
  id: string;
  x: number;
  y: number;
  z: number;
}

export type CourtyardScenePhase =
  | 'inactive'
  | 'waiting_for_window_gaze'
  | 'messenger_arriving'
  | 'courtyard_scene_active';

export interface WindowObservationSnapshot {
  /** True when the active scene contains at least one `POI_Window_*` portal. */
  hasWindows: boolean;
  /** Current automated courtyard narrative stage. */
  phase: CourtyardScenePhase;
  /** True when player is looking outward through an open window into the courtyard. */
  lookingThroughWindow: boolean;
  /** True when standing close to a window (`<= 1.95 m`) while facing outside. */
  atWindow: boolean;
  /** ID of the currently observed window portal, or null. */
  activeWindowId: string | null;
  /** Continuous [0.26..1.0] acoustic openness between indoor room and open courtyard. */
  windowClarity: number;
  /** [0..1] progress of `NPC_Messenger` rushing from archway to `POI_Messenger`. */
  messengerArrivalProgress: number;
  /** True on the exact tick `NPC_Messenger` arrives and the hero courtyard scene starts. */
  justTriggeredHeroScene: boolean;
  /** Courtyard zone currently framed through the window (for gaze-driven overhearing). */
  observedCourtyardZoneId: string | null;
}

const GAZE_TRIGGER_HOLD_SEC = 0.55;
const NEAR_WINDOW_TRIGGER_HOLD_SEC = 0.22;
const MESSENGER_ARRIVAL_DURATION_SEC = 2.35;

const _toWin = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _toZone = new THREE.Vector3();

function smoothstep01(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export class WindowObservationDirector {
  private portals: WindowPortal[] = [];
  private phase: CourtyardScenePhase = 'inactive';
  private gazeHoldSec = 0;
  private arrivalElapsedSec = 0;
  private heroActiveElapsedSec = 0;
  private windowClarity = 1.0;

  private entrancePos = new THREE.Vector3(-2.65, 0, -6.2);
  private targetPos = new THREE.Vector3(0.02, 0, 1.05);
  private hasEntrancePos = false;

  public configure(options: {
    portals: WindowPortal[];
    messengerEntrancePos?: THREE.Vector3 | null;
    messengerTargetPos?: THREE.Vector3 | null;
  }): void {
    this.portals = options.portals.map((p) => ({
      id: p.id,
      position: p.position.clone(),
      outwardNormal: p.outwardNormal.clone().setY(0).normalize(),
      halfWidth: p.halfWidth,
    }));

    this.gazeHoldSec = 0;
    this.arrivalElapsedSec = 0;
    this.heroActiveElapsedSec = 0;

    if (options.messengerEntrancePos) {
      this.entrancePos.copy(options.messengerEntrancePos);
      this.hasEntrancePos = true;
    } else {
      this.hasEntrancePos = false;
    }
    if (options.messengerTargetPos) {
      this.targetPos.copy(options.messengerTargetPos);
    }

    if (this.portals.length > 0) {
      this.phase = 'waiting_for_window_gaze';
      this.windowClarity = 0.34;
    } else {
      this.phase = 'inactive';
      this.windowClarity = 1.0;
    }
  }

  public isIndoorWindowScene(): boolean {
    return this.portals.length > 0;
  }

  public getPhase(): CourtyardScenePhase {
    return this.phase;
  }

  public getMessengerEntrancePosition(): THREE.Vector3 {
    return this.entrancePos;
  }

  public getMessengerTargetPosition(): THREE.Vector3 {
    return this.targetPos;
  }

  public hasCustomEntrancePosition(): boolean {
    return this.hasEntrancePos;
  }

  /**
   * Computes current world XZ position & facing yaw for `NPC_Messenger` during
   * waiting / arrival phases. Returns null once `courtyard_scene_active` or `inactive`.
   */
  public evaluateMessengerPose(outPos: THREE.Vector3): { yaw: number; isRunning: boolean } | null {
    if (this.phase === 'inactive' || this.phase === 'courtyard_scene_active') {
      return null;
    }
    const u =
      this.phase === 'messenger_arriving'
        ? smoothstep01(this.arrivalElapsedSec / MESSENGER_ARRIVAL_DURATION_SEC)
        : 0;

    outPos.lerpVectors(this.entrancePos, this.targetPos, u);
    const dx = this.targetPos.x - this.entrancePos.x;
    const dz = this.targetPos.z - this.entrancePos.z;
    const yaw = Math.atan2(dx, dz);
    return {
      yaw,
      isRunning: this.phase === 'messenger_arriving',
    };
  }

  /**
   * Advances deterministic window-gaze detection, messenger arrival, and courtyard zone focus.
   */
  public update(params: {
    playerPos: THREE.Vector3;
    cameraForward: THREE.Vector3;
    courtyardZones: readonly CourtyardZoneTarget[];
    dt: number;
    allowTrigger: boolean;
  }): WindowObservationSnapshot {
    if (this.portals.length === 0) {
      return {
        hasWindows: false,
        phase: 'inactive',
        lookingThroughWindow: false,
        atWindow: false,
        activeWindowId: null,
        windowClarity: 1.0,
        messengerArrivalProgress: 1.0,
        justTriggeredHeroScene: false,
        observedCourtyardZoneId: null,
      };
    }

    const { playerPos, cameraForward, courtyardZones, dt, allowTrigger } = params;
    _fwd.copy(cameraForward).normalize();

    let bestWindow: WindowPortal | null = null;
    let bestScore = 0;
    let bestDistXZ = Infinity;
    let bestOutwardDot = -1;

    for (const portal of this.portals) {
      const dx = portal.position.x - playerPos.x;
      const dz = portal.position.z - playerPos.z;
      const distXZ = Math.hypot(dx, dz);

      // Horizontal alignment with window outward direction (facing into the courtyard)
      const fwdXZLen = Math.hypot(_fwd.x, _fwd.z) || 1;
      const outwardDot = (_fwd.x * portal.outwardNormal.x + _fwd.z * portal.outwardNormal.z) / fwdXZLen;

      // 3D ray direction toward window center (allowing wider angular cone proportional to window width)
      _toWin.subVectors(portal.position, playerPos);
      const dist3D = _toWin.length() || 1;
      _toWin.multiplyScalar(1 / dist3D);
      const aimDot = _fwd.dot(_toWin);

      // Effective angular half-width of the window aperture from current distance
      const angularHalfWidth = Math.atan2(portal.halfWidth + 0.35, Math.max(0.5, distXZ));
      const minAimDot = Math.cos(Math.min(Math.PI * 0.42, angularHalfWidth + 0.22));

      if (outwardDot > 0.32 && aimDot >= minAimDot && distXZ <= 4.6) {
        const proximity = Math.max(0, 1 - distXZ / 5.0);
        const score = outwardDot * 0.55 + aimDot * 0.75 + proximity * 0.45;
        if (score > bestScore) {
          bestScore = score;
          bestWindow = portal;
          bestDistXZ = distXZ;
          bestOutwardDot = outwardDot;
        }
      }
    }

    const lookingThroughWindow = bestWindow !== null;
    const atWindow = lookingThroughWindow && bestDistXZ <= 1.95 && bestOutwardDot >= 0.35;

    // Continuous acoustic clarity:
    // - Back of room looking inward: ~0.30 (soft directional outdoor murmur invites player)
    // - Facing open window across room: ~0.68..0.84
    // - Standing at window looking into courtyard: 1.0
    let targetClarity = 0.30;
    if (bestWindow) {
      const distFactor = smoothstep01((4.4 - bestDistXZ) / 3.0);
      targetClarity = 0.58 + 0.42 * distFactor;
    } else {
      // Even without looking directly out, standing near an open window slightly lifts clarity
      let minDist = Infinity;
      for (const p of this.portals) {
        const d = Math.hypot(p.position.x - playerPos.x, p.position.z - playerPos.z);
        if (d < minDist) minDist = d;
      }
      const nearLift = smoothstep01((3.2 - minDist) / 2.4) * 0.24;
      targetClarity = 0.28 + nearLift;
    }

    this.windowClarity = THREE.MathUtils.damp(this.windowClarity, targetClarity, 4.5, Math.max(0, dt));

    // Automatic courtyard scene trigger when player looks through an open window
    let justTriggeredHeroScene = false;
    if (this.phase === 'waiting_for_window_gaze') {
      if (allowTrigger && lookingThroughWindow) {
        this.gazeHoldSec += Math.max(0, dt);
        const threshold = atWindow ? NEAR_WINDOW_TRIGGER_HOLD_SEC : GAZE_TRIGGER_HOLD_SEC;
        if (this.gazeHoldSec >= threshold) {
          this.phase = 'messenger_arriving';
          this.arrivalElapsedSec = 0;
        }
      } else {
        this.gazeHoldSec = Math.max(0, this.gazeHoldSec - Math.max(0, dt) * 0.8);
      }
    } else if (this.phase === 'messenger_arriving') {
      this.arrivalElapsedSec += Math.max(0, dt);
      if (this.arrivalElapsedSec >= MESSENGER_ARRIVAL_DURATION_SEC) {
        this.arrivalElapsedSec = MESSENGER_ARRIVAL_DURATION_SEC;
        this.phase = 'courtyard_scene_active';
        this.heroActiveElapsedSec = 0;
        justTriggeredHeroScene = true;
      }
    } else if (this.phase === 'courtyard_scene_active') {
      this.heroActiveElapsedSec += Math.max(0, dt);
    }

    // Determine which courtyard zone the player is framing through the window
    let observedCourtyardZoneId: string | null = null;
    if (lookingThroughWindow && courtyardZones.length > 0) {
      // Right after the Messenger rushes up to the WaterTrough (first 26 s while viewing out the Main window),
      // keep acoustic focus steadily on the hero WaterTrough conversation unless the player switches to the West window.
      if (
        this.phase === 'courtyard_scene_active' &&
        this.heroActiveElapsedSec < 26.0 &&
        bestWindow?.id === 'POI_Window_Main' &&
        courtyardZones.some((z) => z.id === 'WaterTrough')
      ) {
        observedCourtyardZoneId = 'WaterTrough';
      } else {
        let bestZoneScore = 0.72; // Require deliberate gaze toward the zone
        for (const zone of courtyardZones) {
          _toZone.set(zone.x - playerPos.x, zone.y - playerPos.y, zone.z - playerPos.z);
          const zDist = _toZone.length();
          if (zDist < 0.5) continue;
          _toZone.multiplyScalar(1 / zDist);
          const dot3D = _fwd.dot(_toZone);
          // Slightly prefer closer hero zone (WaterTrough) when gaze dots are similar
          const distWeight = Math.max(0, 1 - zDist / 24) * 0.14;
          const score = dot3D + distWeight;
          if (score > bestZoneScore) {
            bestZoneScore = score;
            observedCourtyardZoneId = zone.id;
          }
        }
        if (!observedCourtyardZoneId && bestWindow?.id === 'POI_Window_Main') {
          const hasTrough = courtyardZones.some((z) => z.id === 'WaterTrough');
          if (hasTrough) observedCourtyardZoneId = 'WaterTrough';
        }
      }
    }

    const messengerArrivalProgress =
      this.phase === 'waiting_for_window_gaze'
        ? 0
        : this.phase === 'messenger_arriving'
          ? smoothstep01(this.arrivalElapsedSec / MESSENGER_ARRIVAL_DURATION_SEC)
          : 1.0;

    return {
      hasWindows: true,
      phase: this.phase,
      lookingThroughWindow,
      atWindow,
      activeWindowId: bestWindow?.id ?? null,
      windowClarity: this.windowClarity,
      messengerArrivalProgress,
      justTriggeredHeroScene,
      observedCourtyardZoneId,
    };
  }
}
