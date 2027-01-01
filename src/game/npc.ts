/**
 * NPC Facial Life, Rhubarb Lip-Sync, Emotion Brows, Look-At Overlay & Viewfinder Focus (Bibel §5, §8, §9)
 *
 * - Maps `<id>.lipsync.json` Rhubarb mouth cues (`A..H, X`) to Bibel §5 viseme shapekeys
 *   (`viseme_A..viseme_H`, `viseme_X`, `jawOpen`, plus legacy `MouthOpen`) with ~60 ms coarticulation.
 * - Deterministic blinking via `SeededRng` (`eyeBlink_L`, `eyeBlink_R`, legacy `Blink`).
 * - Smooth eyebrow/mouth expressions from Ink `# emotion:<Stimmung>` tags
 *   (`browInnerUp`, `browDown`, `mouthSmile`, `mouthFrown`).
 * - Post-animation Head / Neck / Eye Look-At overlay (`applyPostAnimationOverrides`) with anatomical
 *   clamp limits and inertial lag — runs AFTER `AnimationMixer.update(dt)`.
 * - Accurate `< 3.5 m` + central 9:16 viewfinder NPC focus detection (Bibel §9).
 */

import * as THREE from 'three';
import type { EngineClock, SeededRng } from '../engine/clock';
import type { NpcConfig } from '../types';
import {
  createBlinkState,
  createNeutralExpression,
  createZeroVisemeWeights,
  dampVisemeWeights,
  DEFAULT_COARTICULATION_SEC,
  evaluateBlinkWeight,
  mapEmotionToFacialExpression,
  RHUBARB_VISEMES,
  sampleLipsyncVisemes,
  synthesizeFallbackVisemes,
  type BlinkState,
  type FacialExpressionWeights,
  type LipsyncData,
  type VisemeShapekeyName,
  type VisemeWeights,
} from './lipsync';
import {
  createLookAtState,
  DEFAULT_LOOK_AT_LIMITS,
  discoverLookAtBones,
  updateAndApplyLookAtOverlay,
  type LookAtBoneSet,
  type LookAtLimits,
  type LookAtState,
} from './lookAt';
import type { BehaviorDirective } from './npcBehavior';
import type { DialogLine } from './dialogRuntime';

/** Maximum distance (meters) at which an NPC can be addressed (Bibel §9). */
export const INTERACT_MAX_DISTANCE_M = 3.5;

interface MorphTargetBindings {
  mesh: THREE.Mesh;
  visemeIndices: Partial<Record<VisemeShapekeyName, number>>;
  jawOpenIndices: number[];
  blinkIndices: number[];
  browInnerUpIndices: number[];
  browDownIndices: number[];
  mouthSmileIndices: number[];
  mouthFrownIndices: number[];
}

export interface AnimatedNpcRuntime {
  id: string;
  root: THREE.Object3D;
  bones: LookAtBoneSet;
  lookState: LookAtState;
  lookLimits: LookAtLimits;
  morphMeshes: MorphTargetBindings[];
  blinkState: BlinkState;
  blinkRng: SeededRng;
  currentVisemes: VisemeWeights;
  currentExpression: FacialExpressionWeights;
  targetExpression: FacialExpressionWeights;
  baseScaleY: number;
  activeClipName: string | null;
}

const _camWorld = new THREE.Vector3();
const _npcWorld = new THREE.Vector3();
const _targetWorld = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _npcDir = new THREE.Vector3();
const _ndcPos = new THREE.Vector3();

const FALLBACK_NAMED_TARGETS: Record<string, [number, number, number]> = {
  POI_WaterTrough: [1.15, 0.9, 4.15],
  PROP_SpilledPitcher: [0.86, 0.78, 4.22],
  POI_CourtyardWell: [-0.15, 1.0, -1.85],
  POI_CarpenterBench: [4.05, 1.0, -2.15],
  POI_GrainCorner: [-3.55, 0.75, 1.25],
};

export class NpcSystem {
  private runtimes = new Map<string, AnimatedNpcRuntime>();
  private sceneRoot: THREE.Object3D | null = null;
  private readonly blinkRngRoot: SeededRng;

  constructor(
    private readonly clock: EngineClock,
    rng: SeededRng,
  ) {
    this.blinkRngRoot = rng.fork('npc-blinks');
  }

  public bindFromScene(
    sceneRoot: THREE.Object3D,
    interactiveNpcs: NpcConfig[],
    allCharacters?: Map<string, THREE.Object3D>,
  ): void {
    this.runtimes.clear();
    this.sceneRoot = sceneRoot;

    // 1. Bind all discovered NPC_* and ANIMAL_* characters so Look-At, blinks & breathing work for everyone
    const candidateNodes = new Map<string, THREE.Object3D>();
    if (allCharacters) {
      for (const [id, node] of allCharacters.entries()) {
        candidateNodes.set(id, node);
      }
    }

    for (const npcCfg of interactiveNpcs) {
      const node =
        candidateNodes.get(npcCfg.id) ??
        sceneRoot.getObjectByName(npcCfg.nodeName) ??
        null;
      if (node) {
        candidateNodes.set(npcCfg.id, node);
        const wp = new THREE.Vector3();
        node.getWorldPosition(wp);
        npcCfg.position.set(wp.x, 0, wp.z);
      }
    }

    for (const [id, node] of candidateNodes.entries()) {
      const bones = discoverLookAtBones(node);
      const morphMeshes: MorphTargetBindings[] = [];

      node.traverse((ch) => {
        if (!(ch as THREE.Mesh).isMesh) return;
        const cm = ch as THREE.Mesh;
        const dict = cm.morphTargetDictionary;
        if (!dict || !cm.morphTargetInfluences) return;

        const visemeIndices: Partial<Record<VisemeShapekeyName, number>> = {};
        for (const v of RHUBARB_VISEMES) {
          const key = `viseme_${v}` as VisemeShapekeyName;
          if (dict[key] !== undefined) {
            visemeIndices[key] = dict[key];
          }
        }

        const jawOpenIndices: number[] = [];
        for (const k of ['jawOpen', 'MouthOpen']) {
          if (dict[k] !== undefined) jawOpenIndices.push(dict[k]);
        }

        const blinkIndices: number[] = [];
        for (const k of ['eyeBlink_L', 'eyeBlink_R', 'Blink']) {
          if (dict[k] !== undefined) blinkIndices.push(dict[k]);
        }

        const browInnerUpIndices: number[] = [];
        for (const k of ['browInnerUp', 'BrowInnerUp']) {
          if (dict[k] !== undefined) browInnerUpIndices.push(dict[k]);
        }

        const browDownIndices: number[] = [];
        for (const k of ['browDown', 'browDown_L', 'browDown_R', 'BrowDown']) {
          if (dict[k] !== undefined) browDownIndices.push(dict[k]);
        }

        const mouthSmileIndices: number[] = [];
        for (const k of ['mouthSmile', 'mouthSmile_L', 'mouthSmile_R', 'MouthSmile']) {
          if (dict[k] !== undefined) mouthSmileIndices.push(dict[k]);
        }

        const mouthFrownIndices: number[] = [];
        for (const k of ['mouthFrown', 'mouthFrown_L', 'mouthFrown_R', 'MouthFrown']) {
          if (dict[k] !== undefined) mouthFrownIndices.push(dict[k]);
        }

        if (
          Object.keys(visemeIndices).length > 0 ||
          jawOpenIndices.length > 0 ||
          blinkIndices.length > 0 ||
          browInnerUpIndices.length > 0 ||
          browDownIndices.length > 0 ||
          mouthSmileIndices.length > 0 ||
          mouthFrownIndices.length > 0
        ) {
          morphMeshes.push({
            mesh: cm,
            visemeIndices,
            jawOpenIndices,
            blinkIndices,
            browInnerUpIndices,
            browDownIndices,
            mouthSmileIndices,
            mouthFrownIndices,
          });
        }
      });

      const npcBlinkRng = this.blinkRngRoot.fork(id);
      // NPC_Listener turns very slowly & deliberately to emphasize the stillness at the trough
      const lookLimits: LookAtLimits =
        id === 'NPC_Listener'
          ? { ...DEFAULT_LOOK_AT_LIMITS, headLambda: 1.8, eyeLambda: 6.5 }
          : id === 'NPC_Messenger'
            ? { ...DEFAULT_LOOK_AT_LIMITS, headLambda: 5.2, eyeLambda: 15.0 }
            : id.startsWith('ANIMAL_Donkey')
              ? {
                  ...DEFAULT_LOOK_AT_LIMITS,
                  headMaxYawRad: THREE.MathUtils.degToRad(30),
                  headMinPitchRad: THREE.MathUtils.degToRad(-18),
                  headMaxPitchRad: THREE.MathUtils.degToRad(14),
                  headLambda: 1.9,
                  eyeLambda: 6.0,
                }
              : id.startsWith('ANIMAL_Goat')
                ? {
                    ...DEFAULT_LOOK_AT_LIMITS,
                    headMaxYawRad: THREE.MathUtils.degToRad(38),
                    headMinPitchRad: THREE.MathUtils.degToRad(-24),
                    headMaxPitchRad: THREE.MathUtils.degToRad(18),
                    headLambda: 3.6,
                    eyeLambda: 10.0,
                  }
                : DEFAULT_LOOK_AT_LIMITS;

      this.runtimes.set(id, {
        id,
        root: node,
        bones,
        lookState: createLookAtState(),
        lookLimits,
        morphMeshes,
        blinkState: createBlinkState(npcBlinkRng, 0),
        blinkRng: npcBlinkRng,
        currentVisemes: createZeroVisemeWeights(),
        currentExpression: createNeutralExpression(),
        targetExpression: createNeutralExpression(),
        baseScaleY: node.scale.y || 1,
        activeClipName: null,
      });
    }
  }

  /**
   * Synchronizes dynamic interactive NPC world positions (e.g. walking passersby)
   * before viewfinder focus checks.
   */
  public syncInteractivePositions(interactiveNpcs: NpcConfig[]): void {
    for (const cfg of interactiveNpcs) {
      const rt = this.runtimes.get(cfg.id);
      if (!rt) continue;
      rt.root.getWorldPosition(_npcWorld);
      cfg.position.set(_npcWorld.x, 0, _npcWorld.z);
    }
  }

  /**
   * Applies facial morphs (Rhubarb visemes with 60 ms coarticulation, seeded blinks,
   * emotion brows/mouth), breathing, AND post-animation Look-At bone overlays.
   *
   * MUST be called AFTER `SceneRuntime.update()` (`AnimationMixer.update(dt)`) so Look-At
   * quaternions cleanly layer on top of skeletal clips!
   */
  public applyPostAnimationOverrides(options: {
    camera: THREE.Camera;
    activeTalkingSpeaker: string | null;
    speechLevel: number;
    activeLipsync?: {
      speakerId: string;
      timeSec: number;
      data: LipsyncData | null;
    } | null;
    activeLineDirective?: DialogLine | null;
    activeDialogueNpc: NpcConfig | null;
    behaviorDirectives?: Map<string, BehaviorDirective>;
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
      activeLipsync,
      activeLineDirective,
      activeDialogueNpc,
      behaviorDirectives,
      isDemoRunning,
      demoMessengerBlend = 0,
      demoListenerBlend = 0,
    } = options;

    camera.getWorldPosition(_camWorld);

    for (const [npcId, rt] of this.runtimes.entries()) {
      const behavior = behaviorDirectives?.get(npcId);

      // 1. Subtle physical breathing for human NPCs (animals use their baked skeletal Chest bone so hooves stay planted!)
      if (behavior && !npcId.startsWith('ANIMAL_')) {
        rt.root.scale.y = rt.baseScaleY * (1 + behavior.breathOffset);
      }

      // 2. Deterministic Eye Blinks (SeededRng)
      const blinkVal = evaluateBlinkWeight(rt.blinkState, tSec, rt.blinkRng);

      // 3. Rhubarb Lip-Sync Visemes (60 ms coarticulation) or Amplitude Fallback
      const isSpeaking = activeTalkingSpeaker === npcId;
      let targetVisemes: VisemeWeights;
      if (isSpeaking && activeLipsync && activeLipsync.speakerId === npcId && activeLipsync.data) {
        targetVisemes = sampleLipsyncVisemes(
          activeLipsync.data,
          activeLipsync.timeSec,
          DEFAULT_COARTICULATION_SEC,
        );
      } else if (isSpeaking) {
        targetVisemes = synthesizeFallbackVisemes(speechLevel, tSec);
      } else {
        targetVisemes = createZeroVisemeWeights();
      }
      dampVisemeWeights(rt.currentVisemes, targetVisemes, dt, DEFAULT_COARTICULATION_SEC);

      // 4. Emotion Tag -> Eyebrow & Mouth Expression Mapping
      const lineTargetsThisNpc = activeLineDirective && activeLineDirective.speakerId === npcId;
      if (lineTargetsThisNpc && activeLineDirective.emotion) {
        rt.targetExpression = mapEmotionToFacialExpression(activeLineDirective.emotion);
      } else if (behavior?.state === 'laugh') {
        rt.targetExpression = mapEmotionToFacialExpression('lachend_heiter');
      } else if (npcId === 'NPC_Messenger') {
        rt.targetExpression = mapEmotionToFacialExpression('atemlos_dringlich');
      } else if (npcId === 'NPC_Listener') {
        rt.targetExpression = mapEmotionToFacialExpression('ruhig_tief');
      } else {
        rt.targetExpression = createNeutralExpression();
      }

      const exprLambda = 5.5;
      rt.currentExpression.browInnerUp = THREE.MathUtils.damp(
        rt.currentExpression.browInnerUp,
        rt.targetExpression.browInnerUp,
        exprLambda,
        dt,
      );
      rt.currentExpression.browDown = THREE.MathUtils.damp(
        rt.currentExpression.browDown,
        rt.targetExpression.browDown,
        exprLambda,
        dt,
      );
      rt.currentExpression.mouthSmile = THREE.MathUtils.damp(
        rt.currentExpression.mouthSmile,
        rt.targetExpression.mouthSmile,
        exprLambda,
        dt,
      );
      rt.currentExpression.mouthFrown = THREE.MathUtils.damp(
        rt.currentExpression.mouthFrown,
        rt.targetExpression.mouthFrown,
        exprLambda,
        dt,
      );

      // Apply all morph weights to character meshes
      // Note: M3 characters embed full Rhubarb viseme shapekeys (`viseme_A..H`) that already
      // open the jaw anatomically. Never stack `jawOpen` on top of `viseme_*` or the mouth opens 2x!
      const VISEME_AMPLITUDE_SCALE = 0.72;
      for (const mm of rt.morphMeshes) {
        const inf = mm.mesh.morphTargetInfluences;
        if (!inf) continue;

        for (const bIdx of mm.blinkIndices) {
          inf[bIdx] = blinkVal;
        }
        const hasNativeVisemes = Object.keys(mm.visemeIndices).length > 0;
        for (const v of RHUBARB_VISEMES) {
          const key = `viseme_${v}` as VisemeShapekeyName;
          const idx = mm.visemeIndices[key];
          if (idx !== undefined) {
            inf[idx] =
              v === 'X'
                ? rt.currentVisemes[key]
                : rt.currentVisemes[key] * VISEME_AMPLITUDE_SCALE;
          }
        }
        for (const jIdx of mm.jawOpenIndices) {
          inf[jIdx] = hasNativeVisemes ? 0 : rt.currentVisemes.jawOpen * 0.75;
        }
        for (const idx of mm.browInnerUpIndices) {
          inf[idx] = rt.currentExpression.browInnerUp;
        }
        for (const idx of mm.browDownIndices) {
          inf[idx] = rt.currentExpression.browDown;
        }
        for (const idx of mm.mouthSmileIndices) {
          inf[idx] = rt.currentExpression.mouthSmile;
        }
        for (const idx of mm.mouthFrownIndices) {
          inf[idx] = rt.currentExpression.mouthFrown;
        }
      }

      // 5. Post-Animation Head / Neck / Eye Look-At Overlay
      //    Skip skeletal birds & basking lizard so their independent multi-bird rigs play pure!
      if (
        npcId.startsWith('ANIMAL_Dove') ||
        npcId.startsWith('ANIMAL_Sparrow') ||
        npcId.startsWith('ANIMAL_Lizard')
      ) {
        continue;
      }
      if (!rt.bones.headBone && !rt.bones.leftEyeBone && !rt.bones.rightEyeBone) continue;

      let lookTag: string | null = null;
      let targetWeight = 0;

      if (isDemoRunning) {
        if (npcId === 'NPC_Messenger' && demoMessengerBlend > 0.05) {
          lookTag = 'camera';
          targetWeight = demoMessengerBlend * 0.85;
        } else if (npcId === 'NPC_Listener' && demoListenerBlend > 0.05) {
          lookTag = 'camera';
          targetWeight = demoListenerBlend * 0.8;
        }
      } else if (lineTargetsThisNpc && activeLineDirective.lookTarget) {
        lookTag = activeLineDirective.lookTarget;
        targetWeight = 0.85;
      } else if (
        activeDialogueNpc &&
        (activeDialogueNpc.id === npcId ||
          (activeDialogueNpc.zone === 'WaterTrough' &&
            (npcId === 'NPC_Messenger' || npcId === 'NPC_Listener')))
      ) {
        lookTag = 'camera';
        targetWeight = 0.78;
      } else if (isSpeaking) {
        lookTag = 'camera';
        targetWeight = 0.72;
      } else if (behavior?.desiredLookTarget) {
        lookTag = behavior.desiredLookTarget;
        targetWeight = 0.62;
      }

      const resolvedTarget = this.resolveLookTarget(lookTag, _camWorld, _targetWorld);

      updateAndApplyLookAtOverlay({
        root: rt.root,
        bones: rt.bones,
        state: rt.lookState,
        targetWorldPos: resolvedTarget.worldPos,
        presetPitchRad: resolvedTarget.presetPitchRad,
        targetWeight,
        dt,
        limits: rt.lookLimits,
        forwardYawOffset: npcId.startsWith('ANIMAL_') ? Math.PI : 0,
        proceduralPitchRad: behavior ? behavior.proceduralPitchRad * 0.45 : 0,
        proceduralYawRad: behavior ? behavior.proceduralYawRad * 0.6 : 0,
      });
    }
  }

  private resolveLookTarget(
    lookTag: string | null,
    camWorldPos: THREE.Vector3,
    outPos: THREE.Vector3,
  ): { worldPos: THREE.Vector3 | null; presetPitchRad?: number } {
    if (!lookTag || lookTag === 'forward') {
      return { worldPos: null };
    }
    if (lookTag === 'camera') {
      outPos.copy(camWorldPos);
      return { worldPos: outPos };
    }
    if (lookTag === 'work') {
      return { worldPos: null, presetPitchRad: -0.26 };
    }
    if (lookTag === 'ground') {
      return { worldPos: null, presetPitchRad: -0.34 };
    }

    // Resolve another NPC or POI/PROP node in the scene
    const targetRt = this.runtimes.get(lookTag);
    if (targetRt) {
      if (targetRt.bones.headBone) {
        targetRt.bones.headBone.getWorldPosition(outPos);
      } else {
        targetRt.root.getWorldPosition(outPos);
        outPos.y += 1.5;
      }
      return { worldPos: outPos };
    }

    const sceneNode = this.sceneRoot?.getObjectByName(lookTag);
    if (sceneNode) {
      sceneNode.getWorldPosition(outPos);
      return { worldPos: outPos };
    }

    const fallback = FALLBACK_NAMED_TARGETS[lookTag];
    if (fallback) {
      outPos.set(fallback[0], fallback[1], fallback[2]);
      return { worldPos: outPos };
    }

    return { worldPos: null };
  }

  /**
   * Detects the interactive NPC within `< 3.5 m` and framed in the central 9:16 viewfinder region.
   */
  public detectFocusedNpc(
    camera: THREE.PerspectiveCamera,
    playerPos: THREE.Vector3,
    interactiveNpcs: NpcConfig[],
  ): NpcConfig | null {
    _camForward.set(0, 0, -1).applyQuaternion(camera.quaternion);
    _camForward.y = 0;
    if (_camForward.lengthSq() > 1e-6) {
      _camForward.normalize();
    }

    // Account for central 9:16 viewfinder width on widescreen displays
    const aspect = camera.aspect || 9 / 16;
    const nineBySixteen = 9 / 16;
    const viewfinderHalfNdcX = aspect > nineBySixteen ? nineBySixteen / aspect : 1.0;
    const maxCentralNdcX = viewfinderHalfNdcX * 0.56;
    const maxCentralNdcY = 0.52;

    let best: NpcConfig | null = null;
    let bestScore = -Infinity;

    for (const npc of interactiveNpcs) {
      const dx = npc.position.x - playerPos.x;
      const dz = npc.position.z - playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist >= INTERACT_MAX_DISTANCE_M) continue;

      _npcDir.set(dx, 0, dz).normalize();
      const dot = _camForward.dot(_npcDir);
      if (dot < 0.52) continue;

      // Project upper torso / head into NDC to verify NPC sits in central viewfinder zone
      _ndcPos.set(npc.position.x, 1.38, npc.position.z).project(camera);
      if (_ndcPos.z <= 0 || _ndcPos.z >= 1) continue;
      if (Math.abs(_ndcPos.x) > maxCentralNdcX || Math.abs(_ndcPos.y) > maxCentralNdcY) {
        continue;
      }

      const centerProximity = 1 - Math.hypot(_ndcPos.x / maxCentralNdcX, _ndcPos.y / maxCentralNdcY) * 0.5;
      const score = centerProximity * 2.2 + dot * 1.4 - dist * 0.25;
      if (score > bestScore) {
        bestScore = score;
        best = npc;
      }
    }

    return best;
  }

  /**
   * Returns the world-space target for the dedicated 3–4 m real-time sun shadow frustum.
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
    this.sceneRoot = null;
  }
}
