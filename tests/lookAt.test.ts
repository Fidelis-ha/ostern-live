import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  createLookAtState,
  DEFAULT_LOOK_AT_LIMITS,
  updateAndApplyLookAtOverlay,
} from '../src/game/lookAt';

function buildDummyRig() {
  const root = new THREE.Group();
  root.position.set(0, 0, 0);

  const neckBone = new THREE.Bone();
  neckBone.name = 'Neck';
  neckBone.position.set(0, 1.4, 0);

  const headBone = new THREE.Bone();
  headBone.name = 'Head';
  headBone.position.set(0, 0.15, 0);

  const leftEyeBone = new THREE.Bone();
  leftEyeBone.name = 'Eye_L';
  leftEyeBone.position.set(-0.03, 0.06, 0.08);

  const rightEyeBone = new THREE.Bone();
  rightEyeBone.name = 'Eye_R';
  rightEyeBone.position.set(0.03, 0.06, 0.08);

  neckBone.add(headBone);
  headBone.add(leftEyeBone, rightEyeBone);
  root.add(neckBone);
  root.updateMatrixWorld(true);

  return { root, bones: { neckBone, headBone, leftEyeBone, rightEyeBone } };
}

describe('updateAndApplyLookAtOverlay non-accumulation (Review H1)', () => {
  it('does not accumulate bone rotation over 120 frames on static non-keyframed bones', () => {
    const { root, bones } = buildDummyRig();
    const state = createLookAtState();
    const target = new THREE.Vector3(2.0, 1.65, 2.0); // ~45 deg to the right

    for (let i = 0; i < 120; i++) {
      root.updateMatrixWorld(true);
      updateAndApplyLookAtOverlay({
        root,
        bones,
        state,
        targetWorldPos: target,
        targetWeight: 1.0,
        dt: 1 / 60,
      });
    }

    const headEuler = new THREE.Euler().setFromQuaternion(bones.headBone.quaternion, 'YXZ');
    const neckEuler = new THREE.Euler().setFromQuaternion(bones.neckBone.quaternion, 'YXZ');
    const leftEyeEuler = new THREE.Euler().setFromQuaternion(bones.leftEyeBone.quaternion, 'YXZ');
    const totalYaw = Math.abs(headEuler.y + neckEuler.y);

    // Must remain strictly within anatomical headMaxYawRad (48 deg), never spinning multiple turns!
    expect(totalYaw).toBeGreaterThan(THREE.MathUtils.degToRad(30));
    expect(totalYaw).toBeLessThanOrEqual(DEFAULT_LOOK_AT_LIMITS.headMaxYawRad + 0.02);
    expect(Math.abs(leftEyeEuler.y)).toBeLessThanOrEqual(DEFAULT_LOOK_AT_LIMITS.eyeMaxYawRad + 0.02);
  });

  it('returns smoothly to exact rest quaternion when look-at target is cleared', () => {
    const { root, bones } = buildDummyRig();
    const restHead = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, -0.05, 0, 'YXZ'));
    bones.headBone.quaternion.copy(restHead);
    const state = createLookAtState();
    const target = new THREE.Vector3(1.5, 1.7, 2.0);

    for (let i = 0; i < 40; i++) {
      root.updateMatrixWorld(true);
      updateAndApplyLookAtOverlay({
        root,
        bones,
        state,
        targetWorldPos: target,
        targetWeight: 1.0,
        dt: 1 / 60,
      });
    }

    // Clear target and let damping return to rest
    for (let i = 0; i < 180; i++) {
      root.updateMatrixWorld(true);
      updateAndApplyLookAtOverlay({
        root,
        bones,
        state,
        targetWorldPos: null,
        targetWeight: 0,
        dt: 1 / 30,
      });
    }

    expect(bones.headBone.quaternion.angleTo(restHead)).toBeLessThan(0.01);
  });

  it('does not accumulate procedural head yaw/pitch over repeated frames', () => {
    const { root, bones } = buildDummyRig();
    const state = createLookAtState();

    for (let i = 0; i < 90; i++) {
      updateAndApplyLookAtOverlay({
        root,
        bones,
        state,
        targetWorldPos: null,
        targetWeight: 0,
        dt: 1 / 60,
        proceduralPitchRad: 0.08,
        proceduralYawRad: 0.12,
      });
    }

    const headEuler = new THREE.Euler().setFromQuaternion(bones.headBone.quaternion, 'YXZ');
    expect(Math.abs(headEuler.x - 0.08)).toBeLessThan(0.01);
    expect(Math.abs(headEuler.y - 0.12)).toBeLessThan(0.01);
  });

  it('preserves fresh per-frame AnimationMixer poses while layering look-at cleanly', () => {
    const { root, bones } = buildDummyRig();
    const state = createLookAtState();
    const target = new THREE.Vector3(1.0, 1.55, 2.5);

    for (let i = 0; i < 30; i++) {
      // Simulate AnimationMixer writing a fresh animated keyframe pose each tick
      const animYaw = Math.sin(i * 0.2) * 0.15;
      bones.headBone.quaternion.setFromEuler(new THREE.Euler(0, animYaw, 0, 'YXZ'));
      root.updateMatrixWorld(true);

      updateAndApplyLookAtOverlay({
        root,
        bones,
        state,
        targetWorldPos: target,
        targetWeight: 1.0,
        dt: 1 / 60,
      });
    }

    const finalEuler = new THREE.Euler().setFromQuaternion(bones.headBone.quaternion, 'YXZ');
    // Animated pose (<= 0.15 rad) + clamped head look-at (<= 48 deg) stays tightly bounded
    expect(Math.abs(finalEuler.y)).toBeLessThan(DEFAULT_LOOK_AT_LIMITS.headMaxYawRad + 0.2);
  });
});
