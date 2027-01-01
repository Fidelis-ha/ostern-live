/**
 * NPC & Animal Behavior State Machines (Bibel §1, §5, §8, drehbuch.md)
 *
 * Implements the central Tempo-Kontrastprinzip:
 * - Courtyard bustles continuously:
 *   - Brunnenfrauen (`NPC_Well_1..3`): draw_water -> chat -> laugh cycle
 *   - Handwerker (`NPC_Carpenter`): plane_wood, briefly glance_up when player < 3.5 m
 *   - Getreidefrau (`NPC_Grain`): sort_grain -> shoo_chickens / observe_trough
 *   - Passanten (`NPC_Passerby_1..3`): NavMesh loop paths with smooth player avoidance steering
 *   - Tiere (`ANIMAL_Goat`: idle / look_around; `ANIMAL_Chicken_1..3`: peck / wander / alert)
 * - At the water trough (`NPC_Messenger` & `NPC_Listener`):
 *   - Completely rooted/still except breathing & gaze (zero wandering, zero bustling cycles)
 *
 * All time & randomness flow strictly through `EngineClock` and `SeededRng`.
 */

import * as THREE from 'three';
import type { EngineClock, SeededRng } from '../engine/clock';
import type { NavigationSystem } from './navigation';

export type NpcArchetype =
  | 'trough_messenger'
  | 'trough_listener'
  | 'well_woman'
  | 'carpenter'
  | 'grain_woman'
  | 'passerby'
  | 'goat'
  | 'donkey'
  | 'chicken'
  | 'generic';

export type BehaviorStateName =
  | 'still_trough'
  | 'draw_water'
  | 'chat'
  | 'laugh'
  | 'plane_wood'
  | 'glance_up'
  | 'sort_grain'
  | 'shoo_chickens'
  | 'observe_trough'
  | 'walk_loop'
  | 'yield_player'
  | 'pause_chat'
  | 'idle'
  | 'look_around'
  | 'graze_sniff'
  | 'rest_shift'
  | 'peck'
  | 'wander'
  | 'alert'
  | 'talking';

export interface BehaviorDirective {
  id: string;
  archetype: NpcArchetype;
  state: BehaviorStateName;
  desiredClip: string | null;
  desiredLookTarget: string | null;
  /** Subtle breathing amplitude applied to upper body/root Y scale or chest bone. */
  breathOffset: number;
  /** Suggested extra procedural torso pitch (e.g. planing, pecking, drawing water). */
  proceduralPitchRad: number;
  /** Suggested extra procedural head/body yaw offset (e.g. goat looking around). */
  proceduralYawRad: number;
  /** True when the actor moved horizontally this frame. */
  isMoving: boolean;
}

interface ActorBehaviorRuntime {
  id: string;
  archetype: NpcArchetype;
  root: THREE.Object3D;
  homePos: THREE.Vector3;
  homeYaw: number;
  state: BehaviorStateName;
  stateElapsed: number;
  stateDuration: number;
  rng: SeededRng;
  // Carpenter glance cooldown
  glanceCooldown: number;
  // Passerby / Chicken NavMesh pathing
  loopWaypoints: THREE.Vector3[];
  loopIndex: number;
  activePath: THREE.Vector3[];
  walkSpeed: number;
  // Animal look target yaw
  lookYawTarget: number;
  lookYawCurrent: number;
  // Cached directive
  directive: BehaviorDirective;
}

export function classifyNpcArchetype(id: string): NpcArchetype {
  if (id === 'NPC_Messenger') return 'trough_messenger';
  if (id === 'NPC_Listener') return 'trough_listener';
  if (id.startsWith('NPC_Well_')) return 'well_woman';
  if (id === 'NPC_Carpenter') return 'carpenter';
  if (id === 'NPC_Grain') return 'grain_woman';
  if (id.startsWith('NPC_Passerby_')) return 'passerby';
  if (id.startsWith('ANIMAL_Goat')) return 'goat';
  if (id.startsWith('ANIMAL_Donkey')) return 'donkey';
  if (id.startsWith('ANIMAL_Chicken')) return 'chicken';
  return 'generic';
}

/** Courtyard-safe patrol loops for passersby (M2-Hist courtyard layout, clear of well, goat, grain, trough & walls). */
const PASSERBY_LOOPS: Record<string, Array<[number, number]>> = {
  NPC_Passerby_1: [
    [2.05, -7.1],
    [1.95, -3.55],
    [1.75, -1.35],
    [0.85, -3.25],
  ],
  NPC_Passerby_2: [
    [-2.15, -6.5],
    [-1.05, -3.15],
    [-1.35, -0.95],
    [-2.45, -5.25],
  ],
  NPC_Passerby_3: [
    [1.05, -9.2],
    [-1.55, -8.45],
    [-0.4, -7.85],
    [1.55, -8.25],
  ],
};

const _actorPos = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _avoidVec = new THREE.Vector3();
const _moveDir = new THREE.Vector3();

/**
 * Pure avoidance steering calculation: steers a walking NPC smoothly around the player
 * when within `avoidRadius` (default 1.75 m), preventing body clipping.
 */
export function computePlayerAvoidanceSteering(params: {
  actorX: number;
  actorZ: number;
  desiredDirX: number;
  desiredDirZ: number;
  playerX: number;
  playerZ: number;
  avoidRadius?: number;
  hardStopRadius?: number;
}): {
  dirX: number;
  dirZ: number;
  speedMultiplier: number;
  isYielding: boolean;
} {
  const avoidRadius = params.avoidRadius ?? 1.75;
  const hardStopRadius = params.hardStopRadius ?? 0.92;

  const dx = params.actorX - params.playerX;
  const dz = params.actorZ - params.playerZ;
  const dist = Math.hypot(dx, dz);

  let vx = params.desiredDirX;
  let vz = params.desiredDirZ;
  const vLen = Math.hypot(vx, vz);
  if (vLen > 1e-4) {
    vx /= vLen;
    vz /= vLen;
  }

  if (dist >= avoidRadius || dist < 1e-4) {
    return { dirX: vx, dirZ: vz, speedMultiplier: 1.0, isYielding: false };
  }

  // Repulsion vector away from player + gentle right-hand side-step tangent
  const awayX = dx / dist;
  const awayZ = dz / dist;
  const sideX = -awayZ;
  const sideZ = awayX;
  const sideSign = sideX * vx + sideZ * vz >= 0 ? 1 : -1;

  const urgency = Math.min(1, (avoidRadius - dist) / (avoidRadius - hardStopRadius * 0.6));
  const steerX = vx * (1 - urgency * 0.45) + (awayX * 0.65 + sideX * sideSign * 0.85) * urgency;
  const steerZ = vz * (1 - urgency * 0.45) + (awayZ * 0.65 + sideZ * sideSign * 0.85) * urgency;
  const sLen = Math.hypot(steerX, steerZ);

  const outX = sLen > 1e-4 ? steerX / sLen : awayX;
  const outZ = sLen > 1e-4 ? steerZ / sLen : awayZ;

  // Slow down politely when very close to player
  const speedMultiplier = dist < hardStopRadius ? 0.42 : 1 - urgency * 0.25;
  return {
    dirX: outX,
    dirZ: outZ,
    speedMultiplier,
    isYielding: dist < avoidRadius * 0.85,
  };
}

export class NpcBehaviorSystem {
  private actors = new Map<string, ActorBehaviorRuntime>();
  private readonly baseRng: SeededRng;

  constructor(
    private readonly clock: EngineClock,
    rng: SeededRng,
    private readonly navigation?: NavigationSystem,
    private readonly onActorMoved?: (id: string, x: number, z: number) => void,
  ) {
    this.baseRng = rng.fork('npc-behavior-fsm');
  }

  /** Registers all `NPC_*` and `ANIMAL_*` nodes discovered in the scene. */
  public bindActors(charactersMap: Map<string, THREE.Object3D>): void {
    this.actors.clear();

    for (const [id, root] of charactersMap.entries()) {
      const archetype = classifyNpcArchetype(id);
      const actorRng = this.baseRng.fork(id);
      const homePos = root.position.clone();
      const homeYaw = root.rotation.y;

      const loopCoords = PASSERBY_LOOPS[id] ?? [
        [homePos.x - 1.1, homePos.z - 1.2],
        [homePos.x + 1.1, homePos.z - 0.9],
        [homePos.x + 0.9, homePos.z + 1.2],
        [homePos.x - 0.9, homePos.z + 1.0],
      ];
      const loopWaypoints = loopCoords.map(([x, z]) => new THREE.Vector3(x, homePos.y, z));

      const initialState = this.getInitialState(archetype, actorRng);
      const initialDuration = this.pickStateDuration(archetype, initialState, actorRng);

      this.actors.set(id, {
        id,
        archetype,
        root,
        homePos,
        homeYaw,
        state: initialState,
        stateElapsed: actorRng.range(0, initialDuration * 0.6),
        stateDuration: initialDuration,
        rng: actorRng,
        glanceCooldown: 0,
        loopWaypoints,
        loopIndex: 0,
        activePath: [],
        walkSpeed:
          archetype === 'passerby'
            ? actorRng.range(0.88, 1.12)
            : archetype === 'chicken'
              ? actorRng.range(0.42, 0.62)
              : 0,
        lookYawTarget: 0,
        lookYawCurrent: 0,
        directive: {
          id,
          archetype,
          state: initialState,
          desiredClip: null,
          desiredLookTarget: null,
          breathOffset: 0,
          proceduralPitchRad: 0,
          proceduralYawRad: 0,
          isMoving: false,
        },
      });
    }
  }

  public getDirective(id: string): BehaviorDirective | undefined {
    return this.actors.get(id)?.directive;
  }

  public getAllDirectives(): BehaviorDirective[] {
    return Array.from(this.actors.values(), (a) => a.directive);
  }

  public update(options: {
    playerPos: THREE.Vector3;
    activeDialogueNpcId: string | null;
    activeDialogueZone: string | null;
    isDemoRunning: boolean;
  }): void {
    const dt = this.clock.delta();
    const t = this.clock.now();

    for (const actor of this.actors.values()) {
      const isTalkingToPlayer =
        !options.isDemoRunning &&
        (options.activeDialogueNpcId === actor.id ||
          (options.activeDialogueZone === 'WaterTrough' &&
            (actor.archetype === 'trough_messenger' || actor.archetype === 'trough_listener')) ||
          (options.activeDialogueZone === 'CourtyardWell' && actor.archetype === 'well_woman'));

      actor.stateElapsed += dt;
      if (actor.glanceCooldown > 0) {
        actor.glanceCooldown = Math.max(0, actor.glanceCooldown - dt);
      }

      switch (actor.archetype) {
        case 'trough_messenger':
        case 'trough_listener':
          this.updateTroughStillness(actor, t, isTalkingToPlayer);
          break;
        case 'well_woman':
          this.updateWellWoman(actor, t, isTalkingToPlayer);
          break;
        case 'carpenter':
          this.updateCarpenter(actor, t, options.playerPos, isTalkingToPlayer);
          break;
        case 'grain_woman':
          this.updateGrainWoman(actor, t, isTalkingToPlayer);
          break;
        case 'passerby':
          this.updatePasserby(actor, dt, t, options.playerPos, isTalkingToPlayer);
          break;
        case 'goat':
          this.updateGoat(actor, dt, t);
          break;
        case 'donkey':
          this.updateDonkey(actor, dt, t);
          break;
        case 'chicken':
          this.updateChicken(actor, dt, t, options.playerPos);
          break;
        default:
          this.updateGeneric(actor, t);
          break;
      }
    }
  }

  /**
   * Tempo-Kontrastprinzip: Botin & Mann am Wassertrog remain completely rooted in place.
   * Zero wandering, zero bustling cycles — ONLY breathing & gaze.
   */
  private updateTroughStillness(
    actor: ActorBehaviorRuntime,
    t: number,
    isTalkingToPlayer: boolean,
  ): void {
    actor.state = 'still_trough';
    const isMessenger = actor.archetype === 'trough_messenger';

    // Messenger: faster, shallow breathless rhythm (~0.42 Hz); Listener: very slow, deep stillness (~0.18 Hz)
    const breathFreq = isMessenger ? 2.65 : 1.12;
    const breathAmp = isMessenger ? 0.0045 : 0.0024;
    const breath = Math.sin(t * breathFreq) * breathAmp;

    // Listener occasionally glances slowly between Messenger and the spilling pitcher
    let lookTarget: string | null;
    if (isTalkingToPlayer) {
      lookTarget = 'camera';
    } else if (isMessenger) {
      lookTarget = 'NPC_Listener';
    } else {
      const cycle = t % 14.0;
      lookTarget = cycle > 9.5 ? 'PROP_SpilledPitcher' : 'NPC_Messenger';
    }

    actor.directive = {
      id: actor.id,
      archetype: actor.archetype,
      state: 'still_trough',
      desiredClip: isMessenger ? 'Messenger_Talk_Urgent_01' : 'Listener_Frozen_Breath',
      desiredLookTarget: lookTarget,
      breathOffset: breath,
      proceduralPitchRad: 0,
      proceduralYawRad: 0,
      isMoving: false,
    };
  }

  /** Brunnenfrauen: lively draw_water -> chat -> laugh cycle. */
  private updateWellWoman(
    actor: ActorBehaviorRuntime,
    t: number,
    isTalkingToPlayer: boolean,
  ): void {
    if (isTalkingToPlayer) {
      actor.state = 'talking';
      actor.directive = {
        id: actor.id,
        archetype: actor.archetype,
        state: 'talking',
        desiredClip: 'Well_Chat_Laugh',
        desiredLookTarget: 'camera',
        breathOffset: Math.sin(t * 2.1) * 0.003,
        proceduralPitchRad: 0,
        proceduralYawRad: 0,
        isMoving: false,
      };
      return;
    }

    if (actor.state === 'talking' || actor.stateElapsed >= actor.stateDuration) {
      const next: BehaviorStateName =
        actor.state === 'draw_water'
          ? 'chat'
          : actor.state === 'chat'
            ? 'laugh'
            : 'draw_water';
      actor.state = next;
      actor.stateElapsed = 0;
      actor.stateDuration = this.pickStateDuration('well_woman', next, actor.rng);
    }

    const partner = actor.id === 'NPC_Well_1' ? 'NPC_Well_2' : 'NPC_Well_1';
    const pitch =
      actor.state === 'draw_water'
        ? -0.14 + Math.sin(t * 2.4) * 0.08
        : actor.state === 'laugh'
          ? 0.06 + Math.sin(t * 7.5) * 0.04
          : Math.sin(t * 1.8) * 0.03;

    actor.directive = {
      id: actor.id,
      archetype: actor.archetype,
      state: actor.state,
      desiredClip: actor.state === 'draw_water' ? 'Well_Draw_Water' : 'Well_Chat_Laugh',
      desiredLookTarget: actor.state === 'draw_water' ? 'POI_CourtyardWell' : partner,
      breathOffset: Math.sin(t * 2.2) * 0.003,
      proceduralPitchRad: pitch,
      proceduralYawRad: actor.state === 'chat' ? Math.sin(t * 1.4) * 0.09 : 0,
      isMoving: false,
    };
  }

  /** Handwerker: rhythmic planing, briefly glances up at player when < 3.5 m. */
  private updateCarpenter(
    actor: ActorBehaviorRuntime,
    t: number,
    playerPos: THREE.Vector3,
    isTalkingToPlayer: boolean,
  ): void {
    if (isTalkingToPlayer) {
      actor.state = 'talking';
      actor.directive = {
        id: actor.id,
        archetype: actor.archetype,
        state: 'talking',
        desiredClip: 'Carpenter_Look_Up_Skeptical',
        desiredLookTarget: 'camera',
        breathOffset: Math.sin(t * 1.8) * 0.0025,
        proceduralPitchRad: 0,
        proceduralYawRad: 0,
        isMoving: false,
      };
      return;
    }

    actor.root.getWorldPosition(_actorPos);
    const distToPlayer = Math.hypot(_actorPos.x - playerPos.x, _actorPos.z - playerPos.z);

    if (actor.state === 'talking') {
      actor.state = 'plane_wood';
      actor.stateElapsed = 0;
      actor.glanceCooldown = 6.0;
    } else if (actor.state === 'plane_wood') {
      if (distToPlayer < 3.5 && actor.glanceCooldown <= 0) {
        actor.state = 'glance_up';
        actor.stateElapsed = 0;
        actor.stateDuration = actor.rng.range(1.8, 2.8);
      }
    } else if (actor.state === 'glance_up') {
      if (actor.stateElapsed >= actor.stateDuration || distToPlayer > 4.2) {
        actor.state = 'plane_wood';
        actor.stateElapsed = 0;
        actor.glanceCooldown = actor.rng.range(7.0, 12.0);
      }
    }

    const isGlancing = actor.state === 'glance_up';
    actor.directive = {
      id: actor.id,
      archetype: actor.archetype,
      state: actor.state,
      desiredClip: isGlancing ? 'Carpenter_Look_Up_Skeptical' : 'Carpenter_Plane_Loop',
      desiredLookTarget: isGlancing ? 'camera' : 'work',
      breathOffset: Math.sin(t * 2.0) * 0.0025,
      proceduralPitchRad: isGlancing ? 0.04 : -0.18 + Math.sin(t * 4.4) * 0.06,
      proceduralYawRad: 0,
      isMoving: false,
    };
  }

  /** Getreidefrau: calm grain sorting, periodically shoos chickens or looks knowingly toward WaterTrough. */
  private updateGrainWoman(
    actor: ActorBehaviorRuntime,
    t: number,
    isTalkingToPlayer: boolean,
  ): void {
    if (isTalkingToPlayer) {
      actor.state = 'talking';
      actor.directive = {
        id: actor.id,
        archetype: actor.archetype,
        state: 'talking',
        desiredClip: 'Grain_Sort_Loop',
        desiredLookTarget: 'camera',
        breathOffset: Math.sin(t * 1.6) * 0.0025,
        proceduralPitchRad: 0,
        proceduralYawRad: 0,
        isMoving: false,
      };
      return;
    }

    if (actor.state === 'talking' || actor.stateElapsed >= actor.stateDuration) {
      let next: BehaviorStateName = 'sort_grain';
      if (actor.state === 'sort_grain') {
        next = actor.rng.next() < 0.55 ? 'observe_trough' : 'shoo_chickens';
      }
      actor.state = next;
      actor.stateElapsed = 0;
      actor.stateDuration = this.pickStateDuration('grain_woman', next, actor.rng);
    }

    const lookTarget =
      actor.state === 'observe_trough'
        ? 'POI_WaterTrough'
        : actor.state === 'shoo_chickens'
          ? 'ground'
          : 'work';

    actor.directive = {
      id: actor.id,
      archetype: actor.archetype,
      state: actor.state,
      desiredClip: 'Grain_Sort_Loop',
      desiredLookTarget: lookTarget,
      breathOffset: Math.sin(t * 1.55) * 0.0025,
      proceduralPitchRad: actor.state === 'observe_trough' ? 0.02 : -0.2 + Math.sin(t * 2.1) * 0.03,
      proceduralYawRad: actor.state === 'shoo_chickens' ? Math.sin(t * 5.2) * 0.14 : 0,
      isMoving: false,
    };
  }

  /** Passanten: NavMesh loop paths with smooth player-avoidance steering. */
  private updatePasserby(
    actor: ActorBehaviorRuntime,
    dt: number,
    t: number,
    playerPos: THREE.Vector3,
    isTalkingToPlayer: boolean,
  ): void {
    if (isTalkingToPlayer) {
      actor.state = 'talking';
      actor.directive = {
        id: actor.id,
        archetype: actor.archetype,
        state: 'talking',
        desiredClip: 'Passerby_Walk',
        desiredLookTarget: 'camera',
        breathOffset: Math.sin(t * 2.0) * 0.003,
        proceduralPitchRad: 0,
        proceduralYawRad: 0,
        isMoving: false,
      };
      return;
    }

    if (actor.state === 'talking') {
      actor.state = 'walk_loop';
      actor.stateElapsed = 0;
    }

    if (actor.state === 'pause_chat') {
      if (actor.stateElapsed >= actor.stateDuration) {
        actor.state = 'walk_loop';
        actor.stateElapsed = 0;
      } else {
        actor.directive = {
          id: actor.id,
          archetype: actor.archetype,
          state: 'pause_chat',
          desiredClip: 'Passerby_Walk',
          desiredLookTarget: 'POI_CourtyardWell',
          breathOffset: Math.sin(t * 1.9) * 0.003,
          proceduralPitchRad: 0,
          proceduralYawRad: 0,
          isMoving: false,
        };
        return;
      }
    }

    // Ensure an active path to the current loop waypoint.
    // IMPORTANT (DEC-017): Only query player NavigationSystem when this passerby shares the
    // same floor elevation (`|homePos.y - floorY| < 1.0`). When the player is upstairs in the
    // Aliyah (floorY ≈ 3.05 m), courtyard passersby (y = 0) patrol their courtyard-safe loops
    // directly instead of being clamped into the upstairs room bounds!
    if (actor.activePath.length === 0 && actor.loopWaypoints.length > 0) {
      const targetWp = actor.loopWaypoints[actor.loopIndex % actor.loopWaypoints.length];
      const sameFloorAsNav =
        this.navigation !== undefined &&
        Math.abs(actor.homePos.y - this.navigation.floorY) < 1.0;
      if (this.navigation && sameFloorAsNav) {
        actor.activePath = this.navigation.findPath(actor.root.position, targetWp);
      } else {
        actor.activePath = [targetWp.clone()];
      }
    }

    let moved = false;
    let yielding = false;

    if (actor.activePath.length > 0) {
      const nextPt = actor.activePath[0];
      _toTarget.set(nextPt.x - actor.root.position.x, 0, nextPt.z - actor.root.position.z);
      const dist = _toTarget.length();

      if (dist < 0.35) {
        actor.activePath.shift();
        if (actor.activePath.length === 0) {
          actor.loopIndex = (actor.loopIndex + 1) % actor.loopWaypoints.length;
          if (actor.rng.next() < 0.25) {
            actor.state = 'pause_chat';
            actor.stateElapsed = 0;
            actor.stateDuration = actor.rng.range(1.6, 3.2);
            actor.directive = {
              id: actor.id,
              archetype: actor.archetype,
              state: 'pause_chat',
              desiredClip: actor.id === 'NPC_Passerby_2' ? 'Passerby_Walk_Basket' : 'Passerby_Walk',
              desiredLookTarget: 'courtyard',
              breathOffset: Math.sin(t * 1.9) * 0.004,
              proceduralPitchRad: 0,
              proceduralYawRad: Math.sin(t * 0.65) * 0.14,
              isMoving: false,
            };
            return;
          }
        }
      } else {
        const sameFloorAsNav =
          this.navigation !== undefined &&
          Math.abs(actor.homePos.y - this.navigation.floorY) < 1.0;

        _moveDir.copy(_toTarget).divideScalar(dist);
        const steered = sameFloorAsNav
          ? computePlayerAvoidanceSteering({
              actorX: actor.root.position.x,
              actorZ: actor.root.position.z,
              desiredDirX: _moveDir.x,
              desiredDirZ: _moveDir.z,
              playerX: playerPos.x,
              playerZ: playerPos.z,
              avoidRadius: 1.75,
            })
          : {
              dirX: _moveDir.x,
              dirZ: _moveDir.z,
              speedMultiplier: 1.0,
              isYielding: false,
            };
        yielding = steered.isYielding;

        const step = Math.min(dist, actor.walkSpeed * steered.speedMultiplier * dt);
        const rawX = actor.root.position.x + steered.dirX * step;
        const rawZ = actor.root.position.z + steered.dirZ * step;

        const resolved =
          this.navigation && sameFloorAsNav
            ? this.navigation.resolveCollisions(
                rawX,
                rawZ,
                actor.root.position.x,
                actor.root.position.z,
              )
            : { x: rawX, z: rawZ };

        actor.root.position.x = resolved.x;
        actor.root.position.z = resolved.z;
        actor.root.position.y = actor.homePos.y;

        const desiredYaw = Math.atan2(steered.dirX, steered.dirZ);
        const deltaYaw = Math.atan2(
          Math.sin(desiredYaw - actor.root.rotation.y),
          Math.cos(desiredYaw - actor.root.rotation.y),
        );
        actor.root.rotation.y += deltaYaw * Math.min(1, dt * 6.5);

        this.onActorMoved?.(actor.id, resolved.x, resolved.z);
        moved = step > 0.001;
      }
    }

    actor.state = yielding ? 'yield_player' : 'walk_loop';
    actor.directive = {
      id: actor.id,
      archetype: actor.archetype,
      state: actor.state,
      desiredClip: actor.id === 'NPC_Passerby_2' ? 'Passerby_Walk_Basket' : 'Passerby_Walk',
      desiredLookTarget: yielding ? 'camera' : 'forward',
      breathOffset: Math.sin(t * 2.5) * 0.003,
      proceduralPitchRad: 0,
      proceduralYawRad: 0,
      isMoving: moved,
    };
  }

  /** Ziege (`ANIMAL_Goat`): rumination chewing, alert scanning, sniffing near low laundry. */
  private updateGoat(actor: ActorBehaviorRuntime, dt: number, t: number): void {
    if (actor.stateElapsed >= actor.stateDuration) {
      const roll = actor.rng.next();
      const next: BehaviorStateName =
        actor.state === 'idle'
          ? roll < 0.45
            ? 'look_around'
            : 'graze_sniff'
          : actor.state === 'look_around'
            ? roll < 0.40
              ? 'alert'
              : 'idle'
            : 'idle';
      actor.state = next;
      actor.stateElapsed = 0;
      actor.stateDuration = this.pickStateDuration('goat', next, actor.rng);
      actor.lookYawTarget =
        next === 'look_around'
          ? actor.rng.range(-0.48, 0.48)
          : next === 'alert'
            ? actor.rng.range(-0.24, 0.24)
            : 0;
    }

    actor.lookYawCurrent = THREE.MathUtils.damp(actor.lookYawCurrent, actor.lookYawTarget, 3.4, dt);

    const pitch =
      actor.state === 'graze_sniff'
        ? -0.22 + Math.sin(t * 2.2) * 0.04
        : actor.state === 'alert'
          ? 0.08
          : Math.sin(t * 3.1) * 0.025;

    actor.directive = {
      id: actor.id,
      archetype: actor.archetype,
      state: actor.state,
      desiredClip: 'Goat_Idle',
      desiredLookTarget: null,
      breathOffset: 0,
      proceduralPitchRad: pitch,
      proceduralYawRad: actor.lookYawCurrent,
      isMoving: false,
    };
  }

  /** Esel (`ANIMAL_Donkey`): calm heavy breathing, restful sighs, slow radar glances & ear alertness. */
  private updateDonkey(actor: ActorBehaviorRuntime, dt: number, t: number): void {
    if (actor.stateElapsed >= actor.stateDuration) {
      const roll = actor.rng.next();
      const next: BehaviorStateName =
        actor.state === 'idle'
          ? roll < 0.50
            ? 'rest_shift'
            : 'look_around'
          : 'idle';
      actor.state = next;
      actor.stateElapsed = 0;
      actor.stateDuration = this.pickStateDuration('donkey', next, actor.rng);
      actor.lookYawTarget =
        next === 'look_around' ? actor.rng.range(-0.34, 0.34) : 0;
    }

    actor.lookYawCurrent = THREE.MathUtils.damp(actor.lookYawCurrent, actor.lookYawTarget, 1.8, dt);

    const pitch =
      actor.state === 'rest_shift'
        ? -0.11 + Math.sin(t * 1.4) * 0.02
        : actor.state === 'look_around'
          ? 0.03
          : Math.sin(t * 1.55) * 0.015;

    actor.directive = {
      id: actor.id,
      archetype: actor.archetype,
      state: actor.state,
      desiredClip: 'Donkey_Idle',
      desiredLookTarget: null,
      breathOffset: 0,
      proceduralPitchRad: pitch,
      proceduralYawRad: actor.lookYawCurrent,
      isMoving: false,
    };
  }

  /** Hühner (`ANIMAL_Chicken_1..3`): peck -> wander (with player scatter) -> alert. */
  private updateChicken(
    actor: ActorBehaviorRuntime,
    dt: number,
    t: number,
    playerPos: THREE.Vector3,
  ): void {
    const distToPlayer = Math.hypot(
      actor.root.position.x - playerPos.x,
      actor.root.position.z - playerPos.z,
    );

    if (distToPlayer < 1.15 && actor.state !== 'wander') {
      // Gently hop away from player's feet
      actor.state = 'wander';
      actor.stateElapsed = 0;
      actor.stateDuration = actor.rng.range(1.4, 2.2);
      _avoidVec.set(
        actor.root.position.x - playerPos.x,
        0,
        actor.root.position.z - playerPos.z,
      );
      if (_avoidVec.lengthSq() < 1e-4) _avoidVec.set(1, 0, 0);
      _avoidVec.normalize().multiplyScalar(1.1);
      actor.activePath = [
        new THREE.Vector3(
          actor.root.position.x + _avoidVec.x,
          actor.homePos.y,
          actor.root.position.z + _avoidVec.z,
        ),
      ];
    } else if (actor.stateElapsed >= actor.stateDuration) {
      const roll = actor.rng.next();
      const next: BehaviorStateName =
        actor.state === 'peck'
          ? roll < 0.65
            ? 'wander'
            : 'alert'
          : actor.state === 'wander'
            ? 'peck'
            : 'peck';
      actor.state = next;
      actor.stateElapsed = 0;
      actor.stateDuration = this.pickStateDuration('chicken', next, actor.rng);

      if (next === 'wander') {
        const angle = actor.rng.range(0, Math.PI * 2);
        const radius = actor.rng.range(0.45, 1.45);
        actor.activePath = [
          new THREE.Vector3(
            actor.homePos.x + Math.cos(angle) * radius,
            actor.homePos.y,
            actor.homePos.z + Math.sin(angle) * radius,
          ),
        ];
      } else {
        actor.activePath = [];
      }
    }

    let moved = false;
    if (actor.state === 'wander' && actor.activePath.length > 0) {
      const target = actor.activePath[0];
      const dx = target.x - actor.root.position.x;
      const dz = target.z - actor.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.12) {
        actor.activePath = [];
        actor.state = 'peck';
        actor.stateElapsed = 0;
        actor.stateDuration = this.pickStateDuration('chicken', 'peck', actor.rng);
      } else {
        const step = Math.min(dist, actor.walkSpeed * dt);
        const rawX = actor.root.position.x + (dx / dist) * step;
        const rawZ = actor.root.position.z + (dz / dist) * step;
        const resolved = this.navigation
          ? this.navigation.resolveCollisions(rawX, rawZ, actor.root.position.x, actor.root.position.z)
          : { x: rawX, z: rawZ };
        actor.root.position.x = resolved.x;
        actor.root.position.z = resolved.z;
        const desiredYaw = Math.atan2(dx, dz);
        actor.root.rotation.y +=
          Math.atan2(
            Math.sin(desiredYaw - actor.root.rotation.y),
            Math.cos(desiredYaw - actor.root.rotation.y),
          ) * Math.min(1, dt * 8.0);
        this.onActorMoved?.(actor.id, resolved.x, resolved.z);
        moved = step > 0.001;
      }
    }

    const peckPitch =
      actor.state === 'peck' ? -0.35 * Math.pow(Math.max(0, Math.sin(t * 7.5)), 2) : 0.05;

    actor.directive = {
      id: actor.id,
      archetype: actor.archetype,
      state: actor.state,
      desiredClip: 'Chicken_Peck',
      desiredLookTarget: null,
      breathOffset: 0,
      proceduralPitchRad: peckPitch,
      proceduralYawRad: actor.state === 'alert' ? Math.sin(t * 6.0) * 0.28 : 0,
      isMoving: moved,
    };
  }

  private updateGeneric(actor: ActorBehaviorRuntime, t: number): void {
    actor.directive = {
      id: actor.id,
      archetype: actor.archetype,
      state: 'idle',
      desiredClip: null,
      desiredLookTarget: null,
      breathOffset: Math.sin(t * 1.7) * 0.0025,
      proceduralPitchRad: 0,
      proceduralYawRad: 0,
      isMoving: false,
    };
  }

  private getInitialState(archetype: NpcArchetype, rng: SeededRng): BehaviorStateName {
    switch (archetype) {
      case 'trough_messenger':
      case 'trough_listener':
        return 'still_trough';
      case 'well_woman':
        return rng.pick(['draw_water', 'chat', 'laugh'] as const);
      case 'carpenter':
        return 'plane_wood';
      case 'grain_woman':
        return 'sort_grain';
      case 'passerby':
        return 'walk_loop';
      case 'goat':
        return 'idle';
      case 'donkey':
        return 'idle';
      case 'chicken':
        return rng.pick(['peck', 'wander'] as const);
      default:
        return 'idle';
    }
  }

  private pickStateDuration(
    archetype: NpcArchetype,
    state: BehaviorStateName,
    rng: SeededRng,
  ): number {
    switch (archetype) {
      case 'well_woman':
        if (state === 'laugh') return rng.range(2.2, 3.6);
        if (state === 'draw_water') return rng.range(4.5, 7.2);
        return rng.range(4.0, 6.5);
      case 'grain_woman':
        if (state === 'sort_grain') return rng.range(6.0, 9.5);
        if (state === 'observe_trough') return rng.range(2.6, 4.2);
        return rng.range(1.8, 2.8);
      case 'goat':
        if (state === 'idle') return rng.range(4.2, 7.2);
        if (state === 'graze_sniff') return rng.range(3.0, 5.2);
        if (state === 'alert') return rng.range(1.6, 2.8);
        return rng.range(2.6, 4.4);
      case 'donkey':
        if (state === 'idle') return rng.range(5.5, 9.5);
        if (state === 'rest_shift') return rng.range(4.5, 7.0);
        return rng.range(3.2, 5.4);
      case 'chicken':
        if (state === 'peck') return rng.range(2.0, 4.2);
        if (state === 'wander') return rng.range(2.2, 4.5);
        return rng.range(1.0, 1.8);
      default:
        return 5.0;
    }
  }

  public clear(): void {
    this.actors.clear();
  }
}
