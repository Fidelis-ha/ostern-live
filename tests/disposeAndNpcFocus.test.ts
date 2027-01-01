import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { EngineClock, SeededRng } from '../src/engine/clock';
import { disposeObject3D } from '../src/engine/dispose';
import { INTERACT_MAX_DISTANCE_M, NpcSystem } from '../src/game/npc';
import type { NpcConfig } from '../src/types';

function makeNpcConfig(id: string, x: number, z: number): NpcConfig {
  return {
    id,
    name: id,
    role: 'Nachbar',
    nodeName: id,
    zone: 'CourtyardWell',
    position: new THREE.Vector3(x, 0, z),
    initialReactionVoiceId: `${id}_react`,
    choices: [],
  };
}

describe('disposeObject3D (GPU resource cleanup)', () => {
  it('disposes unique geometries, materials, owned textures, and BVH boundsTrees while protecting skipTextures', () => {
    const root = new THREE.Group();

    const sharedGeo = new THREE.BoxGeometry(1, 1, 1);
    const disposeBoundsTree = vi.fn();
    (sharedGeo as THREE.BufferGeometry & { disposeBoundsTree?: () => void }).disposeBoundsTree =
      disposeBoundsTree;
    const geoDisposeSpy = vi.spyOn(sharedGeo, 'dispose');

    const ownedTex = new THREE.Texture();
    const ownedTexDisposeSpy = vi.spyOn(ownedTex, 'dispose');

    const sharedProbeTex = new THREE.Texture();
    const sharedProbeDisposeSpy = vi.spyOn(sharedProbeTex, 'dispose');

    const mat1 = new THREE.MeshStandardMaterial({
      map: ownedTex,
      envMap: sharedProbeTex,
    });
    const mat1DisposeSpy = vi.spyOn(mat1, 'dispose');

    const mat2 = new THREE.MeshStandardMaterial({
      lightMap: ownedTex,
      envMap: sharedProbeTex,
    });
    const mat2DisposeSpy = vi.spyOn(mat2, 'dispose');

    const meshA = new THREE.Mesh(sharedGeo, mat1);
    const meshB = new THREE.Mesh(sharedGeo, [mat1, mat2]);
    root.add(meshA, meshB);

    const skip = new Set<THREE.Texture>([sharedProbeTex]);
    const stats = disposeObject3D(root, skip);

    expect(stats).toEqual({ geometries: 1, materials: 2, textures: 1 });
    expect(disposeBoundsTree).toHaveBeenCalledTimes(1);
    expect(geoDisposeSpy).toHaveBeenCalledTimes(1);
    expect(mat1DisposeSpy).toHaveBeenCalledTimes(1);
    expect(mat2DisposeSpy).toHaveBeenCalledTimes(1);
    expect(ownedTexDisposeSpy).toHaveBeenCalledTimes(1);
    expect(sharedProbeDisposeSpy).not.toHaveBeenCalled();

    // References on materials should be nulled out
    expect(mat1.map).toBeNull();
    expect(mat1.envMap).toBeNull();
    expect(mat2.lightMap).toBeNull();
  });
});

describe('NpcSystem viewfinder focus, shadow target, and facial morphs', () => {
  function makeCamera(aspect = 9 / 16): THREE.PerspectiveCamera {
    const cam = new THREE.PerspectiveCamera(56, aspect, 0.08, 120);
    cam.position.set(0, 1.62, 0);
    cam.lookAt(0, 1.4, -3);
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();
    return cam;
  }

  it('detectFocusedNpc selects centered NPC within 3.5 m and rejects out-of-range or behind-camera NPCs', () => {
    const system = new NpcSystem(new EngineClock(), new SeededRng(42));
    const cam = makeCamera(9 / 16);
    const playerPos = new THREE.Vector3(0, 0, 0);

    const tooFar = makeNpcConfig('NPC_Far', 0, -(INTERACT_MAX_DISTANCE_M + 0.5));
    const behind = makeNpcConfig('NPC_Behind', 0, 2.0);
    const offSide = makeNpcConfig('NPC_Side', 2.4, -1.8);
    const centered = makeNpcConfig('NPC_Center', 0.05, -2.2);

    const focused = system.detectFocusedNpc(cam, playerPos, [tooFar, behind, offSide, centered]);
    expect(focused?.id).toBe('NPC_Center');

    // Without the centered NPC, none of the others qualify
    expect(system.detectFocusedNpc(cam, playerPos, [tooFar, behind, offSide])).toBeNull();
  });

  it('getShadowFocusPosition prefers activeDialogueNpc, then nearest NPC within 5.5 m, else player', () => {
    const system = new NpcSystem(new EngineClock(), new SeededRng(7));
    const root = new THREE.Group();

    const nearNode = new THREE.Object3D();
    nearNode.name = 'NPC_Near';
    nearNode.position.set(1.5, 0, -2.0);

    const activeNode = new THREE.Object3D();
    activeNode.name = 'NPC_Active';
    activeNode.position.set(-2.5, 0, -3.5);

    root.add(nearNode, activeNode);
    root.updateMatrixWorld(true);

    const nearCfg = makeNpcConfig('NPC_Near', 1.5, -2.0);
    const activeCfg = makeNpcConfig('NPC_Active', -2.5, -3.5);
    system.bindFromScene(root, [nearCfg, activeCfg]);

    const out = new THREE.Vector3();
    const playerPos = new THREE.Vector3(0, 0, 0);

    // 1. Active dialogue NPC wins
    system.getShadowFocusPosition(playerPos, activeCfg, out);
    expect(out.x).toBeCloseTo(-2.5, 4);
    expect(out.y).toBeCloseTo(1.25, 4);
    expect(out.z).toBeCloseTo(-3.5, 4);

    // 2. Without active dialogue, nearest NPC within 5.5 m wins
    system.getShadowFocusPosition(playerPos, null, out);
    expect(out.x).toBeCloseTo(1.5, 4);
    expect(out.z).toBeCloseTo(-2.0, 4);

    // 3. Far from all NPCs -> falls back to playerPos
    const farPlayer = new THREE.Vector3(20, 0, 20);
    system.getShadowFocusPosition(farPlayer, null, out);
    expect(out.x).toBeCloseTo(20, 4);
    expect(out.y).toBeCloseTo(1.2, 4);
    expect(out.z).toBeCloseTo(20, 4);
  });

  it('applyPostAnimationOverrides drives Rhubarb visemes and emotion morphs deterministically', () => {
    const clock = new EngineClock({ mode: 'fixed-step' });
    const system = new NpcSystem(clock, new SeededRng(123));
    const root = new THREE.Group();

    const npcNode = new THREE.Group();
    npcNode.name = 'NPC_Messenger';
    const faceMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial());
    faceMesh.morphTargetDictionary = {
      viseme_D: 0,
      jawOpen: 1,
      browInnerUp: 2,
      eyeBlink_L: 3,
    };
    faceMesh.morphTargetInfluences = [0, 0, 0, 0];
    npcNode.add(faceMesh);
    root.add(npcNode);
    root.updateMatrixWorld(true);

    const cfg = makeNpcConfig('NPC_Messenger', 0, -2);
    system.bindFromScene(root, [cfg]);

    const cam = makeCamera();
    clock.step(0.1);
    system.applyPostAnimationOverrides({
      camera: cam,
      activeTalkingSpeaker: 'NPC_Messenger',
      speechLevel: 0.7,
      activeLipsync: {
        speakerId: 'NPC_Messenger',
        timeSec: 0.25,
        data: {
          mouthCues: [{ start: 0.0, end: 0.6, value: 'D' }],
        },
      },
      activeLineDirective: {
        text: 'Er lebt!',
        speakerId: 'NPC_Messenger',
        speakerLabel: 'Maria',
        audioId: 'line_1',
        emotion: 'atemlos_dringlich',
      },
      activeDialogueNpc: cfg,
      isDemoRunning: false,
    });

    expect(faceMesh.morphTargetInfluences[0]).toBeGreaterThan(0.45); // viseme_D
    expect(faceMesh.morphTargetInfluences[1]).toBe(0); // jawOpen suppressed when native viseme_* keys exist
    expect(faceMesh.morphTargetInfluences[2]).toBeGreaterThan(0.1); // browInnerUp
  });
});
