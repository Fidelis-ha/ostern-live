/**
 * Pure Quaternion-Based DeviceOrientation Math (Bibel §11)
 *
 * Converts W3C `DeviceOrientationEvent` angles (`alpha`, `beta`, `gamma`) plus
 * screen orientation angle (`0 | 90 | -90 | 180`) into a smooth, gimbal-flip-free
 * camera yaw/pitch offset relative to the user's initial forward heading.
 */

import * as THREE from 'three';

export interface GyroRawSample {
  alpha: number;
  beta: number;
  gamma: number;
  /** Screen orientation in degrees (0 = portrait, 90 / -90 = landscape, 180 = upside-down). */
  screenOrientationDeg: number;
}

export interface GyroRelativeAngles {
  /** Horizontal yaw delta in radians relative to calibrated forward heading. */
  yaw: number;
  /** Vertical pitch in radians relative to the horizon (0 = upright phone facing horizon). */
  pitch: number;
}

const ZEE = new THREE.Vector3(0, 0, 1);
const UP = new THREE.Vector3(0, 1, 0);
const BASE_FORWARD = new THREE.Vector3(0, 0, -1);
/** -90 deg around X aligns the rear smartphone camera from -Z (into screen) to the horizon. */
const REAR_CAMERA_OFFSET = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2);

const _euler = new THREE.Euler();
const _qScreen = new THREE.Quaternion();
const _qYawCal = new THREE.Quaternion();
const _forward = new THREE.Vector3();

/**
 * Converts a raw W3C DeviceOrientation sample into a world-space Three.js Quaternion
 * matching Three.js's standard DeviceOrientation convention.
 */
export function deviceOrientationToQuaternion(
  sample: GyroRawSample,
  target = new THREE.Quaternion(),
): THREE.Quaternion {
  const alphaRad = THREE.MathUtils.degToRad(sample.alpha);
  const betaRad = THREE.MathUtils.degToRad(sample.beta);
  const gammaRad = THREE.MathUtils.degToRad(sample.gamma);
  const orientRad = THREE.MathUtils.degToRad(sample.screenOrientationDeg);

  // 'YXZ' matches W3C Z-X'-Y'' intrinsic device orientation axes mapped to Three.js Y-up
  _euler.set(betaRad, alphaRad, -gammaRad, 'YXZ');
  target.setFromEuler(_euler);
  target.multiply(REAR_CAMERA_OFFSET);
  _qScreen.setFromAxisAngle(ZEE, -orientRad);
  target.multiply(_qScreen);
  return target;
}

/**
 * Extracts horizontal heading (radians around +Y, 0 = looking along -Z) from a quaternion.
 */
export function extractHeadingFromQuaternion(q: THREE.Quaternion): number {
  _forward.copy(BASE_FORWARD).applyQuaternion(q);
  const horizLen = Math.hypot(_forward.x, _forward.z);
  if (horizLen < 1e-4) return 0;
  return Math.atan2(-_forward.x, -_forward.z);
}

/**
 * Stateful, allocation-free tracker that calibrates the initial physical heading to 0,
 * damps sensor jitter via quaternion slerp, and supports on-demand re-centering.
 */
export class QuaternionGyroTracker {
  private readonly rawQuat = new THREE.Quaternion();
  private readonly smoothQuat = new THREE.Quaternion();
  private readonly calibratedQuat = new THREE.Quaternion();
  private hasSample = false;
  private baseHeadingRad = 0;

  public reset(): void {
    this.hasSample = false;
    this.baseHeadingRad = 0;
    this.rawQuat.identity();
    this.smoothQuat.identity();
    this.calibratedQuat.identity();
  }

  public isCalibrated(): boolean {
    return this.hasSample;
  }

  /** Re-centers the current physical phone heading as the new forward (yaw = 0) direction. */
  public recenter(): void {
    if (!this.hasSample) return;
    this.baseHeadingRad = extractHeadingFromQuaternion(this.smoothQuat);
  }

  /**
   * Feeds a raw DeviceOrientation reading into the tracker.
   * On the first sample, calibrates `baseHeadingRad` so the user stays facing the scene focal point.
   */
  public pushSample(sample: GyroRawSample): void {
    deviceOrientationToQuaternion(sample, this.rawQuat);
    if (!this.hasSample) {
      this.smoothQuat.copy(this.rawQuat);
      this.baseHeadingRad = extractHeadingFromQuaternion(this.smoothQuat);
      this.hasSample = true;
    }
  }

  /**
   * Advances quaternion slerp smoothing using EngineClock `dtSec` and returns
   * gimbal-flip-free relative `(yaw, pitch)` angles in radians.
   */
  public sampleSmoothed(dtSec: number, smoothingLambda = 14): GyroRelativeAngles {
    if (!this.hasSample) {
      return { yaw: 0, pitch: 0 };
    }

    const alpha = dtSec > 0 ? 1 - Math.exp(-smoothingLambda * dtSec) : 1;
    this.smoothQuat.slerp(this.rawQuat, THREE.MathUtils.clamp(alpha, 0, 1));

    _qYawCal.setFromAxisAngle(UP, -this.baseHeadingRad);
    this.calibratedQuat.copy(_qYawCal).multiply(this.smoothQuat);

    _forward.copy(BASE_FORWARD).applyQuaternion(this.calibratedQuat);
    const yaw = Math.atan2(-_forward.x, -_forward.z);
    const pitch = Math.asin(THREE.MathUtils.clamp(_forward.y, -1, 1));

    return { yaw, pitch };
  }
}

/** Reads current screen orientation angle in degrees across Safari, Chrome, and Firefox. */
export function getScreenOrientationDeg(): number {
  if (typeof window === 'undefined') return 0;
  const screenAngle = window.screen?.orientation?.angle;
  if (typeof screenAngle === 'number' && Number.isFinite(screenAngle)) {
    return screenAngle;
  }
  const legacyOrient = (window as unknown as { orientation?: number }).orientation;
  return typeof legacyOrient === 'number' && Number.isFinite(legacyOrient) ? legacyOrient : 0;
}

/** Detects touch smartphones & tablets including iPadOS (which reports a Macintosh UA). */
export function isTouchCapableDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) return true;
  if (navigator.maxTouchPoints > 1) return true;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(pointer: coarse)').matches;
  }
  return false;
}

/** Returns true when the app is running inside an embedded iframe (e.g. AI Studio Preview). */
export function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}
