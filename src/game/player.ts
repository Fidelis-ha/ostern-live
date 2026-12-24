/**
 * First-Person Story-Cam Player Controller (Bibel §11, DEC-008)
 *
 * - NO virtual joystick!
 * - Mobile & Desktop: Tap/Click on ground -> Recast NavMesh pathfinding, smooth
 *   acceleration/deceleration, subtle ground destination ring.
 * - Gyroscope: Gimbal-flip-free Quaternion tracking (`QuaternionGyroTracker`),
 *   supports `deviceorientationabsolute` + `deviceorientation`, iOS 13+ permission
 *   flow, accurate iPadOS/touch detection, EngineClock-driven 1.5s signal watchdog
 *   distinguishing Preview iFrame blocks (`blocked-iframe`) vs missing hardware (`no-signal`),
 *   manual on/off toggle, and on-demand heading re-centering.
 * - Desktop: WASD / Arrow keys movement, Q/E smooth turn, left/right mouse drag
 *   to look around & turn, automatic canvas keyboard focus, and optional Pointer-Lock
 *   free mouse-look toggled via `M` or the desktop hint (`Esc` to release).
 * - Eye height 1.62 m (from scene.json), gentle handheld motion driven by EngineClock,
 *   fully disabled when `"Bewegung reduzieren"` is active.
 */

import * as THREE from 'three';
import type { EngineClock } from '../engine/clock';
import type { NavigationSystem } from './navigation';
import {
  getScreenOrientationDeg,
  isRunningInIframe,
  isTouchCapableDevice,
  QuaternionGyroTracker,
} from './gyroMath';

export type GyroStatus =
  | 'unknown'
  | 'needs-permission'
  | 'listening'
  | 'granted'
  | 'off'
  | 'blocked-iframe'
  | 'no-signal'
  | 'denied'
  | 'unsupported';

export interface PlayerControllerCallbacks {
  onFootstep?: () => void;
  onGyroStatusChange?: (status: GyroStatus) => void;
  onPointerLockChange?: (locked: boolean) => void;
}

const GYRO_WATCHDOG_TIMEOUT_SEC = 1.5;

export class PlayerController {
  public eyeHeight = 1.62;
  public floorY = 0;
  public position = new THREE.Vector3(-0.15, 1.62, 6.45);
  public yaw = 0.04;
  public pitch = -0.04;
  public controlsLocked = true;
  public reduceMotion = false;

  public readonly targetRingMesh: THREE.Mesh;

  private keys = new Set<string>();
  private lookPointerId: number | null = null;
  private lookPointerButton = 0;
  private lastLookX = 0;
  private lastLookY = 0;
  private pointerDownPos = new THREE.Vector2();
  private pointerMoved = false;
  private pointerLockActive = false;

  // NavMesh multi-waypoint path & smooth velocity envelope
  private waypoints: THREE.Vector3[] = [];
  private currentSpeed = 0;
  private readonly maxWalkSpeed = 2.15;

  // Quaternion Gyroscope state + EngineClock signal watchdog
  private gyroStatus: GyroStatus = 'unknown';
  private gyroListening = false;
  private gyroHasAbsoluteSignal = false;
  private gyroWatchdogSec = 0;
  private gyroTracker = new QuaternionGyroTracker();
  private gyroUnbindFns: Array<() => void> = [];

  // Handheld bobbing & breathing (zeroed when reduceMotion = true)
  private walkCycle = 0;
  private lastStepCycle = 0;

  private readonly _ndc = new THREE.Vector2();
  private readonly boundHandlers: Array<() => void> = [];

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly scene: THREE.Scene,
    private readonly domCanvas: HTMLElement,
    private readonly navigation: NavigationSystem,
    private readonly clock: EngineClock,
    private readonly callbacks: PlayerControllerCallbacks = {},
  ) {
    // Allow immediate keyboard focus on the 3D viewport for WASD / Arrow / M keys
    if (this.domCanvas.tabIndex < 0) {
      this.domCanvas.tabIndex = 0;
    }

    // Subtle ground destination ring for tap/click-to-walk
    const ringGeo = new THREE.RingGeometry(0.17, 0.24, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf7dfb9,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.targetRingMesh = new THREE.Mesh(ringGeo, ringMat);
    this.targetRingMesh.name = 'UI_WalkTargetRing';
    this.targetRingMesh.position.set(0, 0.035, 0);
    this.targetRingMesh.visible = false;
    this.scene.add(this.targetRingMesh);

    this.detectInitialGyroStatus();
    this.bindInputs();
  }

  public setSpawn(position: THREE.Vector3, yaw: number, eyeHeight: number, floorY = 0): void {
    this.floorY = floorY;
    this.eyeHeight = eyeHeight;
    this.position.set(position.x, floorY + eyeHeight, position.z);
    this.yaw = yaw;
    this.pitch = floorY > 1.0 ? -0.16 : -0.04;
    this.waypoints = [];
    this.currentSpeed = 0;
    this.targetRingMesh.position.y = floorY + 0.035;
    this.targetRingMesh.visible = false;
    this.gyroTracker.reset();
    this.applyCameraTransform(0, 0, 0);
  }

  public setPose(x: number, z: number, yaw: number, pitch = -0.04): void {
    this.position.set(x, this.floorY + this.eyeHeight, z);
    this.yaw = yaw;
    this.pitch = pitch;
    this.waypoints = [];
    this.targetRingMesh.visible = false;
    this.applyCameraTransform(0, 0, 0);
  }

  public focusForKeyboard(): void {
    try {
      this.domCanvas.focus({ preventScroll: true });
    } catch {
      // Ignore focus failures in headless or restricted contexts
    }
  }

  public hasGyroApi(): boolean {
    return typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;
  }

  public getGyroStatus(): GyroStatus {
    return this.gyroStatus;
  }

  public needsIosGyroPrompt(): boolean {
    return this.gyroStatus === 'needs-permission';
  }

  public isPointerLocked(): boolean {
    return this.pointerLockActive;
  }

  public togglePointerLock(): void {
    if (typeof document === 'undefined' || this.controlsLocked) return;
    if (document.pointerLockElement === this.domCanvas) {
      document.exitPointerLock?.();
      return;
    }
    try {
      this.focusForKeyboard();
      const maybePromise = this.domCanvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {});
      }
    } catch {
      // Pointer lock unavailable in this browser/sandbox
    }
  }

  public exitPointerLock(): void {
    if (typeof document !== 'undefined' && document.pointerLockElement === this.domCanvas) {
      document.exitPointerLock?.();
    }
  }

  /**
   * Requests DeviceOrientation permission (iOS 13+) or starts live sensor listening
   * with the EngineClock signal watchdog (Android / iPadOS / convertible devices).
   */
  public async requestGyroscopePermission(): Promise<GyroStatus> {
    if (!this.hasGyroApi()) {
      this.setGyroStatus('unsupported');
      return this.gyroStatus;
    }

    const doe = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof doe.requestPermission === 'function') {
      try {
        const res = await doe.requestPermission();
        if (res === 'granted') {
          this.startGyroListening();
        } else {
          this.detachGyroListeners();
          this.setGyroStatus('denied');
        }
      } catch {
        // iOS Safari rejects requestPermission inside cross-origin iframes
        this.detachGyroListeners();
        this.setGyroStatus(isRunningInIframe() ? 'blocked-iframe' : 'denied');
      }
      return this.gyroStatus;
    }

    // Android / non-iOS browsers: attach listeners & verify live signal via watchdog
    this.startGyroListening();
    return this.gyroStatus;
  }

  /** Manual user switch from SettingsDrawer to enable or disable Gyroscope anytime. */
  public async setGyroEnabled(enabled: boolean): Promise<GyroStatus> {
    if (!enabled) {
      this.detachGyroListeners();
      this.gyroTracker.reset();
      this.setGyroStatus('off');
      return this.gyroStatus;
    }
    return this.requestGyroscopePermission();
  }

  /** Re-centers current physical phone orientation as forward look direction. */
  public recenterGyro(): void {
    this.gyroTracker.recenter();
    this.pitch = -0.04;
  }

  public declineGyroscope(): void {
    this.detachGyroListeners();
    this.setGyroStatus('denied');
  }

  public update(): void {
    if (this.controlsLocked) {
      this.targetRingMesh.visible = false;
      this.currentSpeed = 0;
      return;
    }

    const dt = this.clock.delta();
    const elapsedSec = this.clock.now();

    // EngineClock-driven Gyroscope Signal Watchdog (detects silent iFrame/Android blocks)
    if (this.gyroStatus === 'listening') {
      this.gyroWatchdogSec += dt;
      if (this.gyroWatchdogSec >= GYRO_WATCHDOG_TIMEOUT_SEC) {
        this.detachGyroListeners();
        this.setGyroStatus(isRunningInIframe() ? 'blocked-iframe' : 'no-signal');
      }
    }

    // Optional keyboard smooth turn (Q / E)
    const turnSpeed = 1.65;
    if (this.keys.has('KeyQ')) this.yaw += turnSpeed * dt;
    if (this.keys.has('KeyE')) this.yaw -= turnSpeed * dt;

    let moveForward = 0;
    let moveRight = 0;

    // Desktop WASD & Arrow keys movement
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;

    const hasKeyboardInput = Math.abs(moveForward) > 0.01 || Math.abs(moveRight) > 0.01;
    if (hasKeyboardInput) {
      this.waypoints = [];
      this.targetRingMesh.visible = false;
    }

    const gyroAngles =
      this.gyroStatus === 'granted' && this.gyroTracker.isCalibrated()
        ? this.gyroTracker.sampleSmoothed(dt)
        : { yaw: 0, pitch: 0 };

    const effectiveYaw = this.yaw + gyroAngles.yaw;
    const effectivePitch = THREE.MathUtils.clamp(
      this.pitch + gyroAngles.pitch,
      -0.85,
      0.85,
    );

    let movedDist = 0;

    if (hasKeyboardInput) {
      const fwdX = -Math.sin(effectiveYaw);
      const fwdZ = -Math.cos(effectiveYaw);
      const rightX = Math.cos(effectiveYaw);
      const rightZ = -Math.sin(effectiveYaw);

      let vx = fwdX * moveForward + rightX * moveRight;
      let vz = fwdZ * moveForward + rightZ * moveRight;
      const vLen = Math.hypot(vx, vz);
      if (vLen > 1.0) {
        vx /= vLen;
        vz /= vLen;
      }

      // Smooth acceleration envelope
      this.currentSpeed = THREE.MathUtils.damp(
        this.currentSpeed,
        this.maxWalkSpeed,
        9.0,
        dt,
      );
      const next = this.navigation.resolveCollisions(
        this.position.x + vx * this.currentSpeed * dt,
        this.position.z + vz * this.currentSpeed * dt,
        this.position.x,
        this.position.z,
      );
      movedDist = Math.hypot(next.x - this.position.x, next.z - this.position.z);
      this.position.x = next.x;
      this.position.z = next.z;
    } else if (this.waypoints.length > 0) {
      const nextWp = this.waypoints[0];
      const dx = nextWp.x - this.position.x;
      const dz = nextWp.z - this.position.z;
      const dist = Math.hypot(dx, dz);

      const isFinalWp = this.waypoints.length === 1;
      const arrivalRadius = isFinalWp ? 0.14 : 0.28;

      if (dist < arrivalRadius) {
        this.waypoints.shift();
        if (this.waypoints.length === 0) {
          this.targetRingMesh.visible = false;
          this.currentSpeed = 0;
        }
      } else {
        // Gentle acceleration + soft deceleration on final approach
        const targetSpeed = isFinalWp
          ? Math.min(this.maxWalkSpeed * 0.94, Math.max(0.45, dist * 2.2))
          : this.maxWalkSpeed * 0.94;
        this.currentSpeed = THREE.MathUtils.damp(this.currentSpeed, targetSpeed, 6.5, dt);

        const step = Math.min(dist, this.currentSpeed * dt);
        const next = this.navigation.resolveCollisions(
          this.position.x + (dx / dist) * step,
          this.position.z + (dz / dist) * step,
          this.position.x,
          this.position.z,
        );
        movedDist = Math.hypot(next.x - this.position.x, next.z - this.position.z);

        // If blocked by obstacle, abort current path cleanly
        if (step > 0.008 && movedDist < step * 0.12) {
          this.waypoints = [];
          this.targetRingMesh.visible = false;
          this.currentSpeed = 0;
        } else {
          this.position.x = next.x;
          this.position.z = next.z;
          if (!this.reduceMotion) {
            this.targetRingMesh.scale.setScalar(0.94 + 0.09 * Math.sin(elapsedSec * 4.5));
          } else {
            this.targetRingMesh.scale.setScalar(1.0);
          }
        }
      }
    } else {
      this.currentSpeed = THREE.MathUtils.damp(this.currentSpeed, 0, 10.0, dt);
    }

    // Footstep triggers & subtle documentary handheld motion (disabled when reduceMotion = true)
    if (movedDist > 0.0005) {
      this.walkCycle += (movedDist / 0.62) * Math.PI;
      if (Math.floor(this.walkCycle / Math.PI) > Math.floor(this.lastStepCycle / Math.PI)) {
        this.callbacks.onFootstep?.();
      }
      this.lastStepCycle = this.walkCycle;
    }

    const motionScale = this.reduceMotion ? 0 : 1;
    const walkBobY = movedDist > 0.0005 ? Math.sin(this.walkCycle * 2) * 0.02 * motionScale : 0;
    const walkSwayX = movedDist > 0.0005 ? Math.cos(this.walkCycle) * 0.01 * motionScale : 0;
    const idleBreathY = Math.sin(elapsedSec * 1.65) * 0.0038 * motionScale;
    const idleHandRoll = Math.sin(elapsedSec * 1.1) * 0.0026 * motionScale;

    this.applyCameraTransform(
      walkSwayX,
      walkBobY + idleBreathY,
      idleHandRoll,
      effectiveYaw,
      effectivePitch,
    );
  }

  public dispose(): void {
    this.exitPointerLock();
    this.detachGyroListeners();
    for (const unbind of this.boundHandlers) {
      unbind();
    }
    this.boundHandlers.length = 0;
    this.scene.remove(this.targetRingMesh);
    this.targetRingMesh.geometry.dispose();
    (this.targetRingMesh.material as THREE.Material).dispose();
  }

  private applyCameraTransform(
    offsetX: number,
    offsetY: number,
    roll: number,
    yaw = this.yaw,
    pitch = this.pitch,
  ): void {
    this.camera.position.set(
      this.position.x + offsetX,
      this.floorY + this.eyeHeight + offsetY,
      this.position.z,
    );
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = yaw;
    this.camera.rotation.x = pitch;
    this.camera.rotation.z = roll;
  }

  private detectInitialGyroStatus(): void {
    if (!this.hasGyroApi()) {
      this.setGyroStatus('unsupported');
      return;
    }

    const isTouch = isTouchCapableDevice();
    if (!isTouch) {
      // Desktop browsers start in manual-off state (mouse/WASD primary), but user can still test in Settings
      this.setGyroStatus('off');
      return;
    }

    const doe = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof doe.requestPermission === 'function') {
      this.setGyroStatus('needs-permission');
    } else {
      // Android / non-iOS touch device: start listening & run 1.5s live signal watchdog
      this.startGyroListening();
    }
  }

  private setGyroStatus(next: GyroStatus): void {
    if (this.gyroStatus === next) return;
    this.gyroStatus = next;
    this.callbacks.onGyroStatusChange?.(next);
  }

  private startGyroListening(): void {
    this.detachGyroListeners();
    if (typeof window === 'undefined') return;

    this.gyroListening = true;
    this.gyroHasAbsoluteSignal = false;
    this.gyroWatchdogSec = 0;
    this.gyroTracker.reset();
    this.setGyroStatus('listening');

    const handleReading = (ev: DeviceOrientationEvent, isAbsoluteSource: boolean) => {
      if (
        typeof ev.alpha !== 'number' ||
        typeof ev.beta !== 'number' ||
        typeof ev.gamma !== 'number' ||
        !Number.isFinite(ev.alpha) ||
        !Number.isFinite(ev.beta) ||
        !Number.isFinite(ev.gamma)
      ) {
        return;
      }

      // Prefer `deviceorientationabsolute` on Android once active to prevent duplicate jitter
      if (isAbsoluteSource) {
        this.gyroHasAbsoluteSignal = true;
      } else if (this.gyroHasAbsoluteSignal) {
        return;
      }

      if (this.gyroStatus !== 'granted') {
        this.setGyroStatus('granted');
      }

      if (this.controlsLocked) return;

      this.gyroTracker.pushSample({
        alpha: ev.alpha,
        beta: ev.beta,
        gamma: ev.gamma,
        screenOrientationDeg: getScreenOrientationDeg(),
      });
    };

    const onAbs = (ev: Event) => handleReading(ev as DeviceOrientationEvent, true);
    const onRel = (ev: DeviceOrientationEvent) => handleReading(ev, false);

    window.addEventListener('deviceorientationabsolute', onAbs);
    window.addEventListener('deviceorientation', onRel);
    this.gyroUnbindFns.push(
      () => window.removeEventListener('deviceorientationabsolute', onAbs),
      () => window.removeEventListener('deviceorientation', onRel),
    );
  }

  private detachGyroListeners(): void {
    if (!this.gyroListening && this.gyroUnbindFns.length === 0) return;
    this.gyroListening = false;
    this.gyroHasAbsoluteSignal = false;
    for (const unbind of this.gyroUnbindFns) {
      unbind();
    }
    this.gyroUnbindFns.length = 0;
  }

  private bindInputs(): void {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'KeyM' && !e.repeat && !this.controlsLocked) {
        this.togglePointerLock();
        return;
      }

      this.keys.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };

    const onWindowBlur = () => {
      this.keys.clear();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        this.keys.clear();
      }
    };

    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === this.domCanvas;
      if (locked !== this.pointerLockActive) {
        this.pointerLockActive = locked;
        this.callbacks.onPointerLockChange?.(locked);
      }
    };

    const onPointerLockMouseMove = (e: MouseEvent) => {
      if (!this.pointerLockActive || this.controlsLocked) return;
      const sens = 0.0024;
      this.yaw -= e.movementX * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * sens, -0.85, 0.85);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    document.addEventListener('mousemove', onPointerLockMouseMove);

    this.boundHandlers.push(
      () => window.removeEventListener('keydown', onKeyDown),
      () => window.removeEventListener('keyup', onKeyUp),
      () => window.removeEventListener('blur', onWindowBlur),
      () => document.removeEventListener('visibilitychange', onVisibilityChange),
      () => document.removeEventListener('pointerlockchange', onPointerLockChange),
      () => document.removeEventListener('mousemove', onPointerLockMouseMove),
    );

    const onPointerDown = (e: PointerEvent) => {
      if (this.controlsLocked) return;
      // Support left button (0) and right button (2) for desktop drag-to-look
      if (e.button !== 0 && e.button !== 2) return;
      this.focusForKeyboard();
      this.lookPointerId = e.pointerId;
      this.lookPointerButton = e.button;
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;
      this.pointerDownPos.set(e.clientX, e.clientY);
      this.pointerMoved = false;
      try {
        this.domCanvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic events
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (this.controlsLocked || this.pointerLockActive || e.pointerId !== this.lookPointerId) {
        return;
      }
      const dx = e.clientX - this.lastLookX;
      const dy = e.clientY - this.lastLookY;
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;

      if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 7) {
        this.pointerMoved = true;
      }

      const sens = 0.0038;
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -0.85, 0.85);
    };

    const onPointerEnd = (e: PointerEvent) => {
      if (e.pointerId !== this.lookPointerId) return;
      const wasPrimaryClick = this.lookPointerButton === 0;
      this.lookPointerId = null;
      if (wasPrimaryClick && !this.pointerMoved && !this.controlsLocked && !this.pointerLockActive) {
        this.trySetWalkDestination(e.clientX, e.clientY);
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (!this.controlsLocked) {
        e.preventDefault();
      }
    };

    this.domCanvas.addEventListener('pointerdown', onPointerDown);
    this.domCanvas.addEventListener('pointermove', onPointerMove);
    this.domCanvas.addEventListener('pointerup', onPointerEnd);
    this.domCanvas.addEventListener('pointercancel', onPointerEnd);
    this.domCanvas.addEventListener('contextmenu', onContextMenu);

    this.boundHandlers.push(
      () => this.domCanvas.removeEventListener('pointerdown', onPointerDown),
      () => this.domCanvas.removeEventListener('pointermove', onPointerMove),
      () => this.domCanvas.removeEventListener('pointerup', onPointerEnd),
      () => this.domCanvas.removeEventListener('pointercancel', onPointerEnd),
      () => this.domCanvas.removeEventListener('contextmenu', onContextMenu),
    );
  }

  private trySetWalkDestination(clientX: number, clientY: number): void {
    const rect = this.domCanvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    this._ndc.set(
      ((clientX - rect.left) / w) * 2 - 1,
      -((clientY - rect.top) / h) * 2 + 1,
    );

    const hit = this.navigation.raycastGround(this._ndc, this.camera);
    if (!hit) return;

    const path = this.navigation.findPath(this.position, hit);
    if (path.length === 0) return;

    this.waypoints = path;
    const finalDest = path[path.length - 1];
    this.targetRingMesh.position.set(finalDest.x, this.floorY + 0.035, finalDest.z);
    this.targetRingMesh.visible = true;
  }
}
