import * as THREE from 'three';
import { ControlMode } from '../types';

export interface ObstacleCircle {
  x: number;
  z: number;
  r: number;
}

export class PlayerController {
  public mode: ControlMode = 'joystick';
  public readonly eyeHeight = 1.62;
  public position = new THREE.Vector3(-0.15, 1.62, 6.45);
  public yaw = 0.04; // Looking north across the courtyard toward well & trough
  public pitch = -0.04;

  private keys = new Set<string>();
  private joyVec = new THREE.Vector2(0, 0);
  private joyTouchId: number | null = null;
  private lookPointerId: number | null = null;
  private lastLookX = 0;
  private lastLookY = 0;
  private pointerDownPos = new THREE.Vector2();
  private pointerMoved = false;

  // Mode B: Tap-to-walk target + DeviceOrientation Gyroscope
  private walkTarget: THREE.Vector3 | null = null;
  public readonly targetRingMesh: THREE.Mesh;
  private gyroEnabled = false;
  private gyroBaseAlpha: number | null = null;
  private gyroDeltaYaw = 0;
  private gyroPitch = 0;

  // Natural handheld camera bobbing & breathing
  private walkCycle = 0;
  private lastStepCycle = 0;
  public controlsLocked = false;

  // Courtyard walkable bounds & obstacle colliders (Three.js coordinates: X right, Y up, -Z north)
  private readonly bounds = { minX: -4.45, maxX: 4.35, minZ: -5.45, maxZ: 8.15 };
  public obstacles: ObstacleCircle[] = [
    { x: -0.15, z: -1.85, r: 1.48 }, // CourtyardWell
    { x: 1.48, z: 4.45, r: 1.05 },   // WaterTrough
    { x: 4.05, z: -2.15, r: 1.15 },  // CarpenterBench
    { x: -3.75, z: 1.15, r: 1.18 },  // GrainCorner baskets/sacks
    { x: 0.52, z: 3.85, r: 0.58 },   // NPC_Messenger
    { x: -0.48, z: 4.35, r: 0.58 },  // NPC_Listener
  ];

  private raycaster = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private onStepCallback?: () => void;

  constructor(
    private camera: THREE.PerspectiveCamera,
    scene: THREE.Scene,
    private domCanvas: HTMLElement,
    private joystickZone: HTMLElement,
    private joystickStick: HTMLElement,
    onStep?: () => void,
  ) {
    this.onStepCallback = onStep;

    // Subtle ground destination ring for Mode B / Desktop click-to-walk
    const ringGeo = new THREE.RingGeometry(0.18, 0.25, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf7dfb9,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
    });
    this.targetRingMesh = new THREE.Mesh(ringGeo, ringMat);
    this.targetRingMesh.position.set(0, 0.04, 0);
    this.targetRingMesh.visible = false;
    scene.add(this.targetRingMesh);

    this.bindInputs();
  }

  public async setMode(nextMode: ControlMode): Promise<void> {
    this.mode = nextMode;
    this.walkTarget = null;
    this.targetRingMesh.visible = false;
    this.joyVec.set(0, 0);
    this.joystickStick.style.transform = 'translate(0px, 0px)';

    if (nextMode === 'camera') {
      await this.requestGyroPermissionIfNeeded();
    }
  }

  private async requestGyroPermissionIfNeeded(): Promise<void> {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
    const doe = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof doe.requestPermission === 'function') {
      try {
        const res = await doe.requestPermission();
        if (res !== 'granted') return;
      } catch {
        return;
      }
    }
    if (!this.gyroEnabled) {
      this.gyroEnabled = true;
      this.gyroBaseAlpha = null;
      window.addEventListener('deviceorientation', (ev) => {
        if (this.mode !== 'camera' || ev.alpha === null || ev.beta === null) return;
        if (this.gyroBaseAlpha === null) {
          this.gyroBaseAlpha = ev.alpha;
        }
        let dAlpha = ev.alpha - this.gyroBaseAlpha;
        if (dAlpha > 180) dAlpha -= 360;
        if (dAlpha < -180) dAlpha += 360;
        this.gyroDeltaYaw = THREE.MathUtils.degToRad(dAlpha);
        // Portrait phone held upright (~70-90 deg beta = horizon)
        const relPitch = THREE.MathUtils.clamp((ev.beta - 78) * 0.85, -48, 48);
        this.gyroPitch = THREE.MathUtils.degToRad(relPitch);
      });
    }
  }

  private bindInputs(): void {
    // Keyboard WASD + Arrow keys
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    // Virtual Joystick Touch/Pointer (Mode A)
    const maxRadius = 28;
    const updateJoy = (clientX: number, clientY: number) => {
      const rect = this.joystickZone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      this.joystickStick.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      this.joyVec.set(dx / maxRadius, dy / maxRadius);
    };

    this.joystickZone.addEventListener('pointerdown', (e) => {
      if (this.controlsLocked || this.mode !== 'joystick') return;
      e.stopPropagation();
      this.joyTouchId = e.pointerId;
      this.joystickZone.setPointerCapture(e.pointerId);
      updateJoy(e.clientX, e.clientY);
    });
    this.joystickZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.joyTouchId) return;
      updateJoy(e.clientX, e.clientY);
    });
    const endJoy = (e: PointerEvent) => {
      if (e.pointerId !== this.joyTouchId) return;
      this.joyTouchId = null;
      this.joyVec.set(0, 0);
      this.joystickStick.style.transform = 'translate(0px, 0px)';
    };
    this.joystickZone.addEventListener('pointerup', endJoy);
    this.joystickZone.addEventListener('pointercancel', endJoy);

    // Look drag + Tap-to-walk on main canvas
    this.domCanvas.addEventListener('pointerdown', (e) => {
      if (this.controlsLocked) return;
      this.lookPointerId = e.pointerId;
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;
      this.pointerDownPos.set(e.clientX, e.clientY);
      this.pointerMoved = false;
      this.domCanvas.setPointerCapture(e.pointerId);
    });

    this.domCanvas.addEventListener('pointermove', (e) => {
      if (this.controlsLocked || e.pointerId !== this.lookPointerId) return;
      const dx = e.clientX - this.lastLookX;
      const dy = e.clientY - this.lastLookY;
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;

      if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 7) {
        this.pointerMoved = true;
      }

      const sens = 0.0038;
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -0.82, 0.78);
    });

    const endLook = (e: PointerEvent) => {
      if (e.pointerId !== this.lookPointerId) return;
      this.lookPointerId = null;
      // Short clean tap on ground -> walk smoothly to clicked courtyard spot (Mode B always, Desktop click convenience too!)
      if (!this.pointerMoved && !this.controlsLocked) {
        this.trySetTapWalkTarget(e.clientX, e.clientY);
      }
    };
    this.domCanvas.addEventListener('pointerup', endLook);
    this.domCanvas.addEventListener('pointercancel', endLook);
  }

  private trySetTapWalkTarget(clientX: number, clientY: number): void {
    // Only trigger tap-walk in Mode B ('camera') or with mouse click on floor
    const ndc = new THREE.Vector2(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    if (this.raycaster.ray.direction.y >= -0.04) return; // Clicked sky/walls above horizon
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
      if (this.mode === 'camera' || hit.distanceTo(this.position) < 9.5) {
        const clamped = this.resolveCollisions(hit.x, hit.z);
        this.walkTarget = new THREE.Vector3(clamped.x, 0, clamped.z);
        this.targetRingMesh.position.set(clamped.x, 0.045, clamped.z);
        this.targetRingMesh.visible = true;
      }
    }
  }

  private resolveCollisions(nx: number, nz: number): { x: number; z: number } {
    let x = THREE.MathUtils.clamp(nx, this.bounds.minX, this.bounds.maxX);
    let z = THREE.MathUtils.clamp(nz, this.bounds.minZ, this.bounds.maxZ);

    for (const ob of this.obstacles) {
      const dx = x - ob.x;
      const dz = z - ob.z;
      const d = Math.hypot(dx, dz);
      if (d < ob.r && d > 1e-4) {
        x = ob.x + (dx / d) * ob.r;
        z = ob.z + (dz / d) * ob.r;
      }
    }
    return {
      x: THREE.MathUtils.clamp(x, this.bounds.minX, this.bounds.maxX),
      z: THREE.MathUtils.clamp(z, this.bounds.minZ, this.bounds.maxZ),
    };
  }

  public update(dt: number, elapsedSec: number): void {
    if (this.controlsLocked) {
      this.targetRingMesh.visible = false;
      return;
    }

    let moveForward = 0;
    let moveRight = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;

    if (this.mode === 'joystick' && this.joyVec.lengthSq() > 0.004) {
      moveForward += -this.joyVec.y;
      moveRight += this.joyVec.x;
      this.walkTarget = null;
      this.targetRingMesh.visible = false;
    }

    if (Math.abs(moveForward) > 0.01 || Math.abs(moveRight) > 0.01) {
      this.walkTarget = null;
      this.targetRingMesh.visible = false;
    }

    const effectiveYaw = this.yaw + (this.mode === 'camera' ? this.gyroDeltaYaw : 0);
    const effectivePitch = THREE.MathUtils.clamp(
      this.pitch + (this.mode === 'camera' ? this.gyroPitch : 0),
      -0.82,
      0.78,
    );

    const speed = 2.15; // Natural human walking speed (m/s)
    let movedDist = 0;

    if (Math.abs(moveForward) > 0.01 || Math.abs(moveRight) > 0.01) {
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

      const next = this.resolveCollisions(
        this.position.x + vx * speed * dt,
        this.position.z + vz * speed * dt,
      );
      movedDist = Math.hypot(next.x - this.position.x, next.z - this.position.z);
      this.position.x = next.x;
      this.position.z = next.z;
    } else if (this.walkTarget) {
      const dx = this.walkTarget.x - this.position.x;
      const dz = this.walkTarget.z - this.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.14) {
        this.walkTarget = null;
        this.targetRingMesh.visible = false;
      } else {
        const step = Math.min(dist, speed * 0.92 * dt);
        const next = this.resolveCollisions(
          this.position.x + (dx / dist) * step,
          this.position.z + (dz / dist) * step,
        );
        movedDist = Math.hypot(next.x - this.position.x, next.z - this.position.z);
        this.position.x = next.x;
        this.position.z = next.z;
        this.targetRingMesh.scale.setScalar(0.92 + 0.12 * Math.sin(elapsedSec * 5.0));
      }
    }

    // Subtle documentary handheld Story-Cam breathing + walking bob (no dramatic shake!)
    if (movedDist > 0.0005) {
      this.walkCycle += (movedDist / 0.62) * Math.PI;
      if (Math.floor(this.walkCycle / Math.PI) > Math.floor(this.lastStepCycle / Math.PI)) {
        this.onStepCallback?.();
      }
      this.lastStepCycle = this.walkCycle;
    }

    const walkBobY = movedDist > 0.0005 ? Math.sin(this.walkCycle * 2) * 0.022 : 0;
    const walkSwayX = movedDist > 0.0005 ? Math.cos(this.walkCycle) * 0.012 : 0;
    const idleBreathY = Math.sin(elapsedSec * 1.65) * 0.004;
    const idleHandRoll = Math.sin(elapsedSec * 1.1) * 0.003;

    this.camera.position.set(
      this.position.x + walkSwayX,
      this.eyeHeight + walkBobY + idleBreathY,
      this.position.z,
    );
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = effectiveYaw;
    this.camera.rotation.x = effectivePitch;
    this.camera.rotation.z = idleHandRoll;
  }
}
