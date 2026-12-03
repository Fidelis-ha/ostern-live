import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  deviceOrientationToQuaternion,
  QuaternionGyroTracker,
} from '../src/game/gyroMath';

describe('QuaternionGyroTracker & deviceOrientationToQuaternion (Bibel §11)', () => {
  it('maps upright portrait orientation (beta=90) to level horizon (yaw=0, pitch=0)', () => {
    const tracker = new QuaternionGyroTracker();
    tracker.pushSample({ alpha: 42, beta: 90, gamma: 0, screenOrientationDeg: 0 });
    const angles = tracker.sampleSmoothed(0);

    expect(tracker.isCalibrated()).toBe(true);
    expect(angles.yaw).toBeCloseTo(0, 4);
    expect(angles.pitch).toBeCloseTo(0, 4);
  });

  it('tracks horizontal panning smoothly across the 360/0 degree wrap boundary', () => {
    const tracker = new QuaternionGyroTracker();
    tracker.pushSample({ alpha: 355, beta: 90, gamma: 0, screenOrientationDeg: 0 });
    expect(tracker.sampleSmoothed(0).yaw).toBeCloseTo(0, 4);

    // Rotate +15 degrees across 360 -> 10 deg
    tracker.pushSample({ alpha: 10, beta: 90, gamma: 0, screenOrientationDeg: 0 });
    const angles = tracker.sampleSmoothed(10, 50); // instant convergence
    expect(THREE.MathUtils.radToDeg(angles.yaw)).toBeCloseTo(15, 1);
    expect(THREE.MathUtils.radToDeg(angles.pitch)).toBeCloseTo(0, 1);
  });

  it('tilts upward past vertical (beta > 90 deg) and downward without gimbal flip', () => {
    const tracker = new QuaternionGyroTracker();
    tracker.pushSample({ alpha: 120, beta: 90, gamma: 0, screenOrientationDeg: 0 });
    tracker.sampleSmoothed(0);

    // Tilt 25 degrees UP past vertical (beta = 115 deg) -> pitch = +25 deg, yaw stays ~0
    tracker.pushSample({ alpha: 120, beta: 115, gamma: 0, screenOrientationDeg: 0 });
    const up = tracker.sampleSmoothed(10, 50);
    expect(THREE.MathUtils.radToDeg(up.pitch)).toBeCloseTo(25, 1);
    expect(THREE.MathUtils.radToDeg(up.yaw)).toBeCloseTo(0, 1);

    // Tilt 30 degrees DOWN (beta = 60 deg) -> pitch = -30 deg, yaw stays ~0
    tracker.pushSample({ alpha: 120, beta: 60, gamma: 0, screenOrientationDeg: 0 });
    const down = tracker.sampleSmoothed(10, 50);
    expect(THREE.MathUtils.radToDeg(down.pitch)).toBeCloseTo(-30, 1);
    expect(THREE.MathUtils.radToDeg(down.yaw)).toBeCloseTo(0, 1);
  });

  it('re-centers current physical heading to yaw = 0 on demand', () => {
    const tracker = new QuaternionGyroTracker();
    tracker.pushSample({ alpha: 0, beta: 90, gamma: 0, screenOrientationDeg: 0 });
    tracker.sampleSmoothed(0);

    tracker.pushSample({ alpha: 65, beta: 90, gamma: 0, screenOrientationDeg: 0 });
    const before = tracker.sampleSmoothed(10, 50);
    expect(THREE.MathUtils.radToDeg(before.yaw)).toBeCloseTo(65, 1);

    tracker.recenter();
    const after = tracker.sampleSmoothed(0);
    expect(after.yaw).toBeCloseTo(0, 4);
  });

  it('produces valid unit quaternions for landscape screen orientation', () => {
    const q = deviceOrientationToQuaternion({
      alpha: 90,
      beta: 45,
      gamma: -30,
      screenOrientationDeg: 90,
    });
    expect(q.length()).toBeCloseTo(1, 5);
  });
});
