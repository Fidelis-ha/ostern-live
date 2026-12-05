/**
 * Smooth Head & Eye Bone Look-At Overlay (Bibel §5, §8, §9)
 *
 * - Runs AFTER `AnimationMixer.update(dt)` so look-at rotations cleanly overlay on top
 *   of active skeletal animations without being overwritten.
 * - Enforces anatomical clamp limits (Grenzwinkel) for head and eyes.
 * - Uses realistic smooth inertial delay (Verzögerung): eyes lead rapidly, head follows softly;
 *   slow/still characters (like `NPC_Listener`) turn even more slowly.
 */

import * as THREE from 'three';

export interface LookAtLimits {
  headMaxYawRad: number;
  headMinPitchRad: number;
  headMaxPitchRad: number;
  eyeMaxYawRad: number;
  eyeMinPitchRad: number;
  eyeMaxPitchRad: number;
  headLambda: number;
  eyeLambda: number;
}

export const DEFAULT_LOOK_AT_LIMITS: LookAtLimits = {
  headMaxYawRad: THREE.MathUtils.degToRad(48),
  headMinPitchRad: THREE.MathUtils.degToRad(-22),
  headMaxPitchRad: THREE.MathUtils.degToRad(26),
  eyeMaxYawRad: THREE.MathUtils.degToRad(22),
  eyeMinPitchRad: THREE.MathUtils.degToRad(-14),
  eyeMaxPitchRad: THREE.MathUtils.degToRad(16),
  headLambda: 4.2,
  eyeLambda: 13.5,
};

export interface LookAtBoneSet {
  headBone?: THREE.Object3D;
  neckBone?: THREE.Object3D;
  leftEyeBone?: THREE.Object3D;
  rightEyeBone?: THREE.Object3D;
}

export interface BoneOverlayTracker {
  baseQuat: THREE.Quaternion;
  lastAppliedQuat: THREE.Quaternion;
  hasLast: boolean;
}

export interface LookAtState {
  currentHeadYaw: number;
  currentHeadPitch: number;
  currentEyeYaw: number;
  currentEyePitch: number;
  currentWeight: number;
  trackers: {
    neck: BoneOverlayTracker;
    head: BoneOverlayTracker;
    leftEye: BoneOverlayTracker;
    rightEye: BoneOverlayTracker;
  };
}

function createBoneTracker(): BoneOverlayTracker {
  return {
    baseQuat: new THREE.Quaternion(),
    lastAppliedQuat: new THREE.Quaternion(),
    hasLast: false,
  };
}

export function createLookAtState(): LookAtState {
  return {
    currentHeadYaw: 0,
    currentHeadPitch: 0,
    currentEyeYaw: 0,
    currentEyePitch: 0,
    currentWeight: 0,
    trackers: {
      neck: createBoneTracker(),
      head: createBoneTracker(),
      leftEye: createBoneTracker(),
      rightEye: createBoneTracker(),
    },
  };
}

function quatApproximatelyEqual(a: THREE.Quaternion, b: THREE.Quaternion): boolean {
  // Handle double-cover (q and -q represent the same orientation)
  const dot = Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w);
  return dot > 0.999999;
}

/**
 * Restores a bone to its pre-overlay base quaternion if the AnimationMixer did NOT
 * overwrite it since last frame, or captures the newly animated pose as the fresh base.
 * Prevents unbounded rotation accumulation across frames (Review H1).
 */
function syncBoneBase(bone: THREE.Object3D, tracker: BoneOverlayTracker): void {
  if (tracker.hasLast && quatApproximatelyEqual(bone.quaternion, tracker.lastAppliedQuat)) {
    bone.quaternion.copy(tracker.baseQuat);
  } else {
    tracker.baseQuat.copy(bone.quaternion);
  }
}

function restoreBoneIfOverlaid(bone: THREE.Object3D | undefined, tracker: BoneOverlayTracker): void {
  if (!bone || !tracker.hasLast) return;
  if (quatApproximatelyEqual(bone.quaternion, tracker.lastAppliedQuat)) {
    bone.quaternion.copy(tracker.baseQuat);
  }
  tracker.hasLast = false;
}

/** Discovers head, neck, and left/right eye bones across Blender/Mixamo/MPFB2/legacy rigs. */
export function discoverLookAtBones(root: THREE.Object3D): LookAtBoneSet {
  const bones: LookAtBoneSet = {};

  root.traverse((obj) => {
    const lower = obj.name.toLowerCase();
    if (!bones.headBone && (lower === 'head' || lower.endsWith('head') || lower.includes('mixamorig:head'))) {
      if (!lower.includes('headtop') && !lower.includes('head_end')) {
        bones.headBone = obj;
      }
    } else if (!bones.neckBone && (lower === 'neck' || lower.endsWith('neck'))) {
      bones.neckBone = obj;
    } else if (
      !bones.leftEyeBone &&
      (lower.includes('eye_l') ||
        lower.includes('eye.l') ||
        lower.includes('lefteye') ||
        lower.includes('left_eye'))
    ) {
      bones.leftEyeBone = obj;
    } else if (
      !bones.rightEyeBone &&
      (lower.includes('eye_r') ||
        lower.includes('eye.r') ||
        lower.includes('righteye') ||
        lower.includes('right_eye'))
    ) {
      bones.rightEyeBone = obj;
    }
  });

  return bones;
}

/**
 * Pure angular computation for relative yaw & pitch from an actor's forward direction
 * toward a world-space look target, clamped to anatomical limits.
 */
export function computeClampedLookAngles(params: {
  actorPos: THREE.Vector3;
  actorWorldYaw: number;
  targetPos: THREE.Vector3;
  limits?: LookAtLimits;
  /** Optional forward offset in radians (legacy rigs face -Z or +Z depending on export). */
  forwardYawOffset?: number;
}): {
  headYaw: number;
  headPitch: number;
  eyeYaw: number;
  eyePitch: number;
  inComfortCone: boolean;
} {
  const limits = params.limits ?? DEFAULT_LOOK_AT_LIMITS;
  const dx = params.targetPos.x - params.actorPos.x;
  const dy = params.targetPos.y - params.actorPos.y;
  const dz = params.targetPos.z - params.actorPos.z;

  const horizDist = Math.max(0.001, Math.hypot(dx, dz));
  const worldYawToTarget = Math.atan2(dx, dz);
  const rawRelYaw = wrapAngleRad(
    worldYawToTarget - params.actorWorldYaw - (params.forwardYawOffset ?? 0),
  );
  const rawPitch = Math.atan2(dy, horizDist);

  // If target is almost completely behind the character (> 115 deg), don't snap neck awkwardly
  const inComfortCone = Math.abs(rawRelYaw) <= THREE.MathUtils.degToRad(115);

  const clampedHeadYaw = inComfortCone
    ? THREE.MathUtils.clamp(rawRelYaw, -limits.headMaxYawRad, limits.headMaxYawRad)
    : 0;
  const clampedHeadPitch = inComfortCone
    ? THREE.MathUtils.clamp(rawPitch, limits.headMinPitchRad, limits.headMaxPitchRad)
    : 0;

  // Eyes pick up the remaining angle (and lead slightly) within eye limits
  const remainingYaw = rawRelYaw - clampedHeadYaw * 0.72;
  const remainingPitch = rawPitch - clampedHeadPitch * 0.72;

  const clampedEyeYaw = inComfortCone
    ? THREE.MathUtils.clamp(remainingYaw, -limits.eyeMaxYawRad, limits.eyeMaxYawRad)
    : 0;
  const clampedEyePitch = inComfortCone
    ? THREE.MathUtils.clamp(remainingPitch, limits.eyeMinPitchRad, limits.eyeMaxPitchRad)
    : 0;

  return {
    headYaw: clampedHeadYaw,
    headPitch: clampedHeadPitch,
    eyeYaw: clampedEyeYaw,
    eyePitch: clampedEyePitch,
    inComfortCone,
  };
}

export function wrapAngleRad(rad: number): number {
  return Math.atan2(Math.sin(rad), Math.cos(rad));
}

const _actorWorldPos = new THREE.Vector3();
const _actorWorldQuat = new THREE.Quaternion();
const _actorEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _overlayEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _overlayQuat = new THREE.Quaternion();
const _procEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _procQuat = new THREE.Quaternion();

/**
 * Smoothly updates LookAtState toward a target world position (or neutral pose if null)
 * and overlays the resulting quaternions onto neck, head, and eye bones without
 * accumulating across frames on static or non-keyframed bones.
 *
 * MUST be invoked AFTER `AnimationMixer.update(dt)` each frame!
 */
export function updateAndApplyLookAtOverlay(params: {
  root: THREE.Object3D;
  bones: LookAtBoneSet;
  state: LookAtState;
  targetWorldPos: THREE.Vector3 | null;
  targetWeight: number;
  dt: number;
  limits?: LookAtLimits;
  /** Optional preset pitch override (e.g. 'work' or 'ground' look tags). */
  presetPitchRad?: number;
  /** Forward offset for character root orientation (Math.PI for legacy rig facing -Z). */
  forwardYawOffset?: number;
  /** Optional non-accumulating procedural head pitch/yaw (e.g. ambient idle/routines). */
  proceduralPitchRad?: number;
  proceduralYawRad?: number;
}): void {
  const {
    root,
    bones,
    state,
    targetWorldPos,
    targetWeight,
    dt,
    limits = DEFAULT_LOOK_AT_LIMITS,
    presetPitchRad,
    forwardYawOffset = 0,
    proceduralPitchRad = 0,
    proceduralYawRad = 0,
  } = params;

  let desiredHeadYaw = 0;
  let desiredHeadPitch = presetPitchRad ?? 0;
  let desiredEyeYaw = 0;
  let desiredEyePitch = presetPitchRad ? presetPitchRad * 0.4 : 0;
  let effectiveWeight = targetWeight;

  if (targetWorldPos && targetWeight > 0.001) {
    if (bones.headBone) {
      bones.headBone.getWorldPosition(_actorWorldPos);
    } else {
      root.getWorldPosition(_actorWorldPos);
      _actorWorldPos.y += 1.5;
    }

    root.getWorldQuaternion(_actorWorldQuat);
    _actorEuler.setFromQuaternion(_actorWorldQuat, 'YXZ');

    const angles = computeClampedLookAngles({
      actorPos: _actorWorldPos,
      actorWorldYaw: _actorEuler.y,
      targetPos: targetWorldPos,
      limits,
      forwardYawOffset,
    });

    if (angles.inComfortCone) {
      desiredHeadYaw = angles.headYaw;
      desiredHeadPitch = angles.headPitch;
      desiredEyeYaw = angles.eyeYaw;
      desiredEyePitch = angles.eyePitch;
    } else {
      effectiveWeight = 0;
    }
  } else if (presetPitchRad === undefined) {
    effectiveWeight = 0;
  }

  // Smooth exponential damping with inertial lag (eyes faster than head)
  state.currentWeight = THREE.MathUtils.damp(state.currentWeight, effectiveWeight, limits.headLambda, dt);
  state.currentHeadYaw = THREE.MathUtils.damp(state.currentHeadYaw, desiredHeadYaw, limits.headLambda, dt);
  state.currentHeadPitch = THREE.MathUtils.damp(state.currentHeadPitch, desiredHeadPitch, limits.headLambda, dt);
  state.currentEyeYaw = THREE.MathUtils.damp(state.currentEyeYaw, desiredEyeYaw, limits.eyeLambda, dt);
  state.currentEyePitch = THREE.MathUtils.damp(state.currentEyePitch, desiredEyePitch, limits.eyeLambda, dt);

  const hasLookOverlay = state.currentWeight >= 0.005;
  const hasProceduralHead =
    Math.abs(proceduralPitchRad) > 0.002 || Math.abs(proceduralYawRad) > 0.002;

  if (!hasLookOverlay && !hasProceduralHead) {
    restoreBoneIfOverlaid(bones.neckBone, state.trackers.neck);
    restoreBoneIfOverlaid(bones.headBone, state.trackers.head);
    restoreBoneIfOverlaid(bones.leftEyeBone, state.trackers.leftEye);
    restoreBoneIfOverlaid(bones.rightEyeBone, state.trackers.rightEye);
    return;
  }

  const w = hasLookOverlay ? state.currentWeight : 0;

  // Neck takes 25% of head rotation if present, head takes 75% (or 100% if no neck bone)
  const neckShare = bones.neckBone ? 0.25 : 0;
  const headShare = 1 - neckShare;

  if (bones.neckBone) {
    if (hasLookOverlay) {
      syncBoneBase(bones.neckBone, state.trackers.neck);
      _overlayEuler.set(
        -state.currentHeadPitch * neckShare * w,
        state.currentHeadYaw * neckShare * w,
        0,
        'YXZ',
      );
      _overlayQuat.setFromEuler(_overlayEuler);
      bones.neckBone.quaternion.multiply(_overlayQuat);
      state.trackers.neck.lastAppliedQuat.copy(bones.neckBone.quaternion);
      state.trackers.neck.hasLast = true;
    } else {
      restoreBoneIfOverlaid(bones.neckBone, state.trackers.neck);
    }
  }

  if (bones.headBone) {
    syncBoneBase(bones.headBone, state.trackers.head);
    if (hasLookOverlay) {
      _overlayEuler.set(
        -state.currentHeadPitch * headShare * w,
        state.currentHeadYaw * headShare * w,
        0,
        'YXZ',
      );
      _overlayQuat.setFromEuler(_overlayEuler);
      bones.headBone.quaternion.multiply(_overlayQuat);
    }
    if (hasProceduralHead) {
      _procEuler.set(proceduralPitchRad, proceduralYawRad, 0, 'YXZ');
      _procQuat.setFromEuler(_procEuler);
      bones.headBone.quaternion.multiply(_procQuat);
    }
    state.trackers.head.lastAppliedQuat.copy(bones.headBone.quaternion);
    state.trackers.head.hasLast = true;
  }

  if (bones.leftEyeBone || bones.rightEyeBone) {
    if (hasLookOverlay) {
      _overlayEuler.set(
        -state.currentEyePitch * w,
        state.currentEyeYaw * w,
        0,
        'YXZ',
      );
      _overlayQuat.setFromEuler(_overlayEuler);
      if (bones.leftEyeBone) {
        syncBoneBase(bones.leftEyeBone, state.trackers.leftEye);
        bones.leftEyeBone.quaternion.multiply(_overlayQuat);
        state.trackers.leftEye.lastAppliedQuat.copy(bones.leftEyeBone.quaternion);
        state.trackers.leftEye.hasLast = true;
      }
      if (bones.rightEyeBone) {
        syncBoneBase(bones.rightEyeBone, state.trackers.rightEye);
        bones.rightEyeBone.quaternion.multiply(_overlayQuat);
        state.trackers.rightEye.lastAppliedQuat.copy(bones.rightEyeBone.quaternion);
        state.trackers.rightEye.hasLast = true;
      }
    } else {
      restoreBoneIfOverlaid(bones.leftEyeBone, state.trackers.leftEye);
      restoreBoneIfOverlaid(bones.rightEyeBone, state.trackers.rightEye);
    }
  }
}
