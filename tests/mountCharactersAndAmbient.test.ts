import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { SceneManifest } from '../src/engine/sceneManifest';
import {
  extractCharacterSubtree,
  retargetSharedClipForCharacter,
  selectCharacterClips,
} from '../src/engine/sceneRuntime';
import { resolveAmbientAssetPrefix } from '../src/game/soundscape';
import { dequantizeNavMeshForRecast } from '../src/game/navigation';

describe('H1 regression: extractCharacterSubtree & selectCharacterClips', () => {
  it('extracts and clones ONLY the named character subtree from a shared legacy GLB without mutating source or dragging ENV meshes', () => {
    const sharedGltfRoot = new THREE.Group();
    sharedGltfRoot.name = 'LegacyCourtyardScene';

    const envWall = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 1), new THREE.MeshStandardMaterial());
    envWall.name = 'ENV_OldCourtyardWall';

    const messenger = new THREE.Group();
    messenger.name = 'NPC_Messenger';
    const pelvis = new THREE.Bone();
    pelvis.name = 'Pelvis_4';
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.6, 0.3), new THREE.MeshStandardMaterial());
    body.name = 'NPC_Messenger_Body';
    messenger.add(pelvis, body);

    const listener = new THREE.Group();
    listener.name = 'NPC_Listener';
    const pelvisL = new THREE.Bone();
    pelvisL.name = 'Pelvis_3';
    listener.add(pelvisL);

    sharedGltfRoot.add(envWall, messenger, listener);

    const extractedMsg = extractCharacterSubtree(sharedGltfRoot, 'NPC_Messenger');
    const extractedLst = extractCharacterSubtree(sharedGltfRoot, 'NPC_Listener');

    // Source scene stays completely intact and unmutated
    expect(sharedGltfRoot.name).toBe('LegacyCourtyardScene');
    expect(sharedGltfRoot.getObjectByName('ENV_OldCourtyardWall')).toBe(envWall);
    expect(sharedGltfRoot.getObjectByName('NPC_Messenger')).toBe(messenger);

    // Extracted nodes are independent clones and do NOT contain legacy courtyard geometry or sibling NPCs
    expect(extractedMsg).not.toBe(messenger);
    expect(extractedMsg).not.toBe(sharedGltfRoot);
    expect(extractedMsg.name).toBe('NPC_Messenger');
    expect(extractedMsg.getObjectByName('NPC_Messenger_Body')).toBeTruthy();
    expect(extractedMsg.getObjectByName('ENV_OldCourtyardWall')).toBeUndefined();
    expect(extractedMsg.getObjectByName('NPC_Listener')).toBeUndefined();

    expect(extractedLst.name).toBe('NPC_Listener');
    expect(extractedLst.getObjectByName('Pelvis_3')).toBeTruthy();
    expect(extractedLst.getObjectByName('ENV_OldCourtyardWall')).toBeUndefined();

    // Mutating extracted clone position never leaks into source or sibling clone
    extractedMsg.position.set(1.2, 0, 3.8);
    expect(messenger.position.x).toBe(0);
    expect(extractedLst.position.x).toBe(0);
  });

  it('selects only clips matching defaultClip or bones inside the extracted character', () => {
    const messenger = new THREE.Group();
    messenger.name = 'NPC_Messenger';
    const bone = new THREE.Bone();
    bone.name = 'Pelvis_4';
    messenger.add(bone);

    const talkClip = new THREE.AnimationClip('Talk_Urgent', 2, [
      new THREE.VectorKeyframeTrack('Pelvis_4.position', [0, 1], [0, 0, 0, 0, 0.1, 0]),
    ]);
    const otherClip = new THREE.AnimationClip('Work_Carpenter', 2, [
      new THREE.VectorKeyframeTrack('Pelvis_0.position', [0, 1], [0, 0, 0, 0, 0.1, 0]),
    ]);

    const selected = selectCharacterClips(messenger, [otherClip, talkClip], 'Talk_Urgent');
    expect(selected.map((c) => c.name)).toEqual(['Talk_Urgent']);
  });

  it('retargetSharedClipForCharacter strips non-Hips translation/scale tracks and rebases rest quaternions across different body rigs', () => {
    // Source template rig (female proportions: Shoulder_L y=+0.078)
    const srcRoot = new THREE.Group();
    const srcHips = new THREE.Bone();
    srcHips.name = 'Hips';
    srcHips.position.set(0, 0.92, 0);
    const srcShoulder = new THREE.Bone();
    srcShoulder.name = 'Shoulder_L';
    srcShoulder.position.set(0.04, 0.078, 0);
    srcShoulder.quaternion.setFromEuler(new THREE.Euler(0.4, 0.2, 0.1));
    srcHips.add(srcShoulder);
    srcRoot.add(srcHips);

    // Target male rig (different Shoulder_L y=-0.058 and different rest orientation)
    const tgtRoot = new THREE.Group();
    const tgtHips = new THREE.Bone();
    tgtHips.name = 'Hips';
    tgtHips.position.set(0, 0.987, 0);
    const tgtShoulder = new THREE.Bone();
    tgtShoulder.name = 'Shoulder_L';
    tgtShoulder.position.set(0.044, -0.058, -0.006);
    tgtShoulder.quaternion.setFromEuler(new THREE.Euler(-0.3, 0.5, -0.2));
    tgtHips.add(tgtShoulder);
    tgtRoot.add(tgtHips);

    // Identity pose at t=0 (matches src rest pose), slight rotation at t=1
    const qDelta = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.25, 0, 0));
    const qAnim0 = srcShoulder.quaternion.clone();
    const qAnim1 = srcShoulder.quaternion.clone().multiply(qDelta);

    const clip = new THREE.AnimationClip('Listener_Frozen_Breath', 1, [
      new THREE.VectorKeyframeTrack('Hips.position', [0, 1], [0, 0.92, 0, 0, 0.90, 0]),
      new THREE.VectorKeyframeTrack('Shoulder_L.position', [0, 1], [0.04, 0.078, 0, 0.04, 0.078, 0]),
      new THREE.VectorKeyframeTrack('Shoulder_L.scale', [0, 1], [1, 1, 1, 1, 1, 1]),
      new THREE.QuaternionKeyframeTrack(
        'Shoulder_L.quaternion',
        [0, 1],
        [qAnim0.x, qAnim0.y, qAnim0.z, qAnim0.w, qAnim1.x, qAnim1.y, qAnim1.z, qAnim1.w],
      ),
    ]);

    const retargeted = retargetSharedClipForCharacter(clip, srcRoot, tgtRoot);
    const trackNames = retargeted.tracks.map((t) => t.name);

    // Non-Hips position and all scale tracks MUST be dropped so target shoulders never hunch
    expect(trackNames).toContain('Hips.position');
    expect(trackNames).toContain('Shoulder_L.quaternion');
    expect(trackNames).not.toContain('Shoulder_L.position');
    expect(trackNames).not.toContain('Shoulder_L.scale');

    // Hips.position at t=0 must match target rest hip height (0.987 m)
    const hipsTrack = retargeted.tracks.find((t) => t.name === 'Hips.position')!;
    expect(hipsTrack.values[1]).toBeCloseTo(0.987, 3);

    // Shoulder_L.quaternion at t=0 must equal target's exact bind pose quaternion
    const shTrack = retargeted.tracks.find((t) => t.name === 'Shoulder_L.quaternion')!;
    const out0 = new THREE.Quaternion(shTrack.values[0], shTrack.values[1], shTrack.values[2], shTrack.values[3]);
    expect(Math.abs(out0.dot(tgtShoulder.quaternion))).toBeCloseTo(1.0, 5);
  });
});

describe('H5 regression: resolveAmbientAssetPrefix', () => {
  const baseManifest = {
    id: 'hof-am-brunnen',
    title: 'Hof am Brunnen',
    timeOfDay: '08:14',
    location: 'Jerusalem',
    environment: {
      tiers: { low: 'env_low.glb', medium: 'env_med.glb', high: 'env_med.glb' },
      hdri: '../../shared/hdri/morning_sky.hdr',
      sun: { direction: [0, -1, 0], intensity: 3, color: '#ffffff' },
    },
    characters: [],
    zones: [],
    player: { spawn: 'SPAWN_Player', eyeHeight: 1.62 },
  } as const;

  it('uses legacy/audio/ambient/ when legacy flag is true', () => {
    const manifest: SceneManifest = {
      ...baseManifest,
      legacy: true,
      audio: { voices: 'legacy/audio/voices/voices_manifest.json' },
    };
    expect(resolveAmbientAssetPrefix(manifest)).toBe('legacy/audio/ambient/');
  });

  it('uses legacy/audio/ambient/ during M2 transition when legacy is omitted but voices are still under legacy/ without audio.ambient', () => {
    const manifest: SceneManifest = {
      ...baseManifest,
      audio: { voices: 'legacy/audio/voices/voices_manifest.json' },
    };
    expect(resolveAmbientAssetPrefix(manifest)).toBe('legacy/audio/ambient/');
  });

  it('keeps legacy/audio/ambient/ fallback when voices migrated to audio/voices/ but audio.ambient is not yet delivered, and switches once audio.ambient is configured', () => {
    const manifestWithNewVoicesOnly: SceneManifest = {
      ...baseManifest,
      audio: { voices: 'audio/voices/voices_manifest.json' },
    };
    expect(resolveAmbientAssetPrefix(manifestWithNewVoicesOnly)).toBe('legacy/audio/ambient/');

    const manifestWithAmbient: SceneManifest = {
      ...baseManifest,
      audio: {
        voices: 'audio/voices/voices_manifest.json',
        ambient: 'audio/ambient/ambient_manifest.json',
      },
    };
    expect(resolveAmbientAssetPrefix(manifestWithAmbient)).toBe('audio/ambient/');
  });
});

describe('Recast NavMesh quantization safety: dequantizeNavMeshForRecast', () => {
  it('unpacks KHR_mesh_quantization normalized Int16 positions into real meter world coordinates', () => {
    const geo = new THREE.BufferGeometry();
    // Simulate meshopt/quantized NAV_Courtyard: Int16 [-32767..+32767] normalized to [-1..+1], scaled by 8.55m
    const raw = new Int16Array([
      -16384, 0, -32767,
       16384, 0, -32767,
       16384, 0,  32767,
    ]);
    geo.setAttribute('position', new THREE.BufferAttribute(raw, 3, true));
    geo.setIndex([0, 1, 2]);

    const srcMesh = new THREE.Mesh(geo);
    srcMesh.position.set(-0.1, 0.02, -1.75);
    srcMesh.scale.set(8.55, 8.55, 8.55);

    const { mesh, dispose } = dequantizeNavMeshForRecast(srcMesh);
    try {
      const pos = mesh.geometry.getAttribute('position');
      expect(pos.array).toBeInstanceOf(Float32Array);
      expect(pos.normalized).toBe(false);
      // Should be ~ -4.375m..+4.175m and ~ -10.3m..+6.8m — NEVER hundreds of kilometers
      expect(pos.getX(0)).toBeCloseTo(-0.1 - 0.5 * 8.55, 1);
      expect(pos.getY(0)).toBeCloseTo(0.02, 2);
      expect(pos.getZ(0)).toBeCloseTo(-1.75 - 8.55, 1);
      expect(pos.getZ(2)).toBeCloseTo(-1.75 + 8.55, 1);
    } finally {
      dispose();
      geo.dispose();
    }
  });
});
