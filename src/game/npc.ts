/**
 * NPC Facial Life, Deterministic Blinks, Lip-Sync & Gaze Controller (Bibel §5, §8)
 *
 * - Supports both legacy morph names (`MouthOpen`, `Blink`) and Bibel §5 ARKit/Rhubarb
 *   shapekey names (`viseme_A..H`, `viseme_X`, `jawOpen`, `eyeBlink_L`, `eyeBlink_R`).
 * - Uses `EngineClock` and `SeededRng` exclusively (zero `Math.random()`).
 * - Finds the nearest active dialogue/hero NPC to drive the dedicated 3–4 m real-time
 *   sun shadow frustum (`getClosestShadowFocusTarget`).
 */

import * as THREE from 'three';
import type { EngineClock, SeededRng } from '../engine/clock';
import type { NpcConfig } from '../types';

export interface AnimatedNpcRuntime {
  id: string;
  root: THREE.Object3D;
  headBone?: THREE.Object3D;
  morphMeshes: Array<{
    mesh: THREE.Mesh;
    mouthIndices: number[];
    blinkIndices: number[];
  }>;
  lookBlend: number;
  nextBlinkAt: number;
  blinkEndAt: number;
}

const _camWorld = new THREE.Vector3();
const _npcWorld = new THREE.Vector3();
const _toCam = new THREE.Vector3();
const _turnAxis = new THREE.Vector3(0, 1, 0);
const _turnQuat = new THREE.Quaternion();
const _camForward = new THREE.Vector3();
const _npcDir = new THREE.Vector3();

export class NpcSystem {
  private runtimes = new Map<string, AnimatedNpcRuntime>();
  private readonly blinkRng: SeededRng;

  constructor(
    private readonly clock: EngineClock,
    rng: SeededRng,
  ) {
    this.blinkRng = rng.fork('npc-blinks');
  }

  public bindFromScene(sceneRoot: THREE.Object3D, interactiveNpcs: NpcConfig[]): void {
    this.runtimes.clear();

    for (const npcCfg of interactiveNpcs) {
      const node = sceneRoot.getObjectByName(npcCfg.nodeName);
      if (!node) continue;

      const wp = new THREE.Vector3();
      node.getWorldPosition(wp);
      npcCfg.position.set(wp.x, 0, wp.z);

      let headBone: THREE.Object3D | undefined;
      const morphMeshes: AnimatedNpcRuntime['morphMeshes'] = [];

      node.traverse((ch) => {
        if (ch.name === 'Head' || ch.name.endsWith('Head') || ch.name.endsWith('head')) {
          headBone = ch;
        }
        if ((ch as THREE.Mesh).isMesh) {
          const cm = ch as THREE.Mesh;
          const dict = cm.morphTargetDictionary;
          if (dict && cm.morphTargetInfluences) {
            const mouthIndices: number[] = [];
            const blinkIndices: number[] = [];

            for (const key of ['MouthOpen', 'jawOpen', 'viseme_A', 'viseme_C']) {
              if (dict[key] !== undefined) mouthIndices.push(dict[key]);
            }
            for (const key of ['Blink', 'eyeBlink_L', 'eyeBlink_R']) {
              if (dict[key] !== undefined) blinkIndices.push(dict[key]);
            }

            if (mouthIndices.length > 0 || blinkIndices.length > 0) {
              morphMeshes.push({ mesh: cm, mouthIndices, blinkIndices });
            }
          }
        }
      });

      this.runtimes.set(npcCfg.id, {
        id: npcCfg.id,
        root: node,
        headBone,
        morphMeshes,
        lookBlend: 0,
        nextBlinkAt: 1.5 + this.blinkRng.next() * 3.0,
        blinkEndAt: 0,
      });
    }
  }

  public update(options: {
    camera: THREE.Camera;
    activeTalkingSpeaker: string | null;
    speechLevel: number;
    activeDialogueNpc: NpcConfig | null;
    isDemoRunning: boolean;
    demoMessengerBlend?: number;
    demoListenerBlend?: number;
  }): void {
    const dt = this.clock.delta();
    const tSec = this.clock.now();
    const {
      camera,
      activeTalkingSpeaker,
      speechLevel,
      activeDialogueNpc,
      isDemoRunning,
      demoMessengerBlend = 0,
      demoListenerBlend = 0,
    } = options;

    camera.getWorldPosition(_camWorld);

    for (const [npcId, rt] of this.runtimes.entries()) {
      // 1. Deterministic Eye Blinks & Live Lip-Sync Morphs
      if (tSec > rt.nextBlinkAt) {
        rt.blinkEndAt = tSec + 0.16;
        rt.nextBlinkAt = tSec + 2.8 + this.blinkRng.next() * 3.4;
      }
      const blinkVal =
        tSec < rt.blinkEndAt
          ? Math.sin(((rt.blinkEndAt - tSec) / 0.16) * Math.PI)
          : 0.0;

      const isSpeaking = activeTalkingSpeaker === npcId;
      const targetMouth = isSpeaking ? speechLevel * 0.78 : 0.0;

      for (const mm of rt.morphMeshes) {
        const inf = mm.mesh.morphTargetInfluences;
        if (!inf) continue;
        for (const bIdx of mm.blinkIndices) {
          inf[bIdx] = blinkVal;
        }
        for (const mIdx of mm.mouthIndices) {
          inf[mIdx] = THREE.MathUtils.lerp(inf[mIdx], targetMouth, Math.min(1, dt * 16));
        }
      }

      // 2. Smooth Head Gaze Toward Story-Cam during speech/interview
      if (!rt.headBone) continue;
      let wantLook = false;
      if (isDemoRunning) {
        if (npcId === 'NPC_Messenger' && demoMessengerBlend > 0.1) wantLook = true;
        if (npcId === 'NPC_Listener' && demoListenerBlend > 0.1) wantLook = true;
      } else if (
        (activeDialogueNpc &&
          (activeDialogueNpc.id === npcId ||
            (activeDialogueNpc.zone === 'WaterTrough' &&
              (npcId === 'NPC_Messenger' || npcId === 'NPC_Listener')))) ||
        activeTalkingSpeaker === npcId
      ) {
        wantLook = true;
      }

      const targetBlend = wantLook ? 0.68 : 0.0;
      rt.lookBlend = THREE.MathUtils.lerp(rt.lookBlend, targetBlend, Math.min(1, dt * 4.5));

      if (rt.lookBlend > 0.01) {
        rt.root.getWorldPosition(_npcWorld);
        _toCam.copy(_camWorld).sub(_npcWorld);
        const worldYawToCam = Math.atan2(_toCam.x, _toCam.z);
        const relYaw = THREE.MathUtils.clamp(
          Math.atan2(
            Math.sin(worldYawToCam - rt.root.rotation.y - Math.PI),
            Math.cos(worldYawToCam - rt.root.rotation.y - Math.PI),
          ),
          -0.68,
          0.68,
        );
        _turnQuat.setFromAxisAngle(_turnAxis, relYaw * rt.lookBlend);
        rt.headBone.quaternion.multiply(_turnQuat);
      }
    }
  }

  /**
   * Detects the interactive NPC currently framed by the Story-Cam reticle within 3.65 m.
   */
  public detectFocusedNpc(
    camera: THREE.Camera,
    playerPos: THREE.Vector3,
    interactiveNpcs: NpcConfig[],
  ): NpcConfig | null {
    _camForward.set(0, 0, -1).applyQuaternion(camera.quaternion);
    _camForward.y = 0;
    _camForward.normalize();

    let best: NpcConfig | null = null;
    let bestScore = -Infinity;

    for (const npc of interactiveNpcs) {
      const dx = npc.position.x - playerPos.x;
      const dz = npc.position.z - playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 3.65) continue;

      _npcDir.set(dx, 0, dz).normalize();
      const dot = _camForward.dot(_npcDir);
      if (dot < 0.58) continue;

      const score = dot * 2.0 - dist * 0.25;
      if (score > bestScore) {
        bestScore = score;
        best = npc;
      }
    }
    return best;
  }

  /**
   * Returns the world-space target for the dedicated 3–4 m real-time sun shadow frustum:
   * prioritizes the active dialogue NPC, otherwise the nearest NPC within 5.5 m,
   * otherwise the player position.
   */
  public getShadowFocusPosition(
    playerPos: THREE.Vector3,
    activeDialogueNpc: NpcConfig | null,
    out: THREE.Vector3,
  ): THREE.Vector3 {
    if (activeDialogueNpc) {
      const rt = this.runtimes.get(activeDialogueNpc.id);
      if (rt) {
        rt.root.getWorldPosition(out);
        out.y += 1.25;
        return out;
      }
    }

    let closestDist = 5.5;
    let found = false;
    for (const rt of this.runtimes.values()) {
      rt.root.getWorldPosition(_npcWorld);
      const d = Math.hypot(_npcWorld.x - playerPos.x, _npcWorld.z - playerPos.z);
      if (d < closestDist) {
        closestDist = d;
        out.set(_npcWorld.x, _npcWorld.y + 1.25, _npcWorld.z);
        found = true;
      }
    }

    if (!found) {
      out.set(playerPos.x, 1.2, playerPos.z);
    }
    return out;
  }

  public clear(): void {
    this.runtimes.clear();
  }
}
