import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  CharacterLodManager,
  computeCharacterLod,
  getLodThresholds,
} from '../src/engine/lodManager';

describe('CharacterLodManager & computeCharacterLod (Bibel §6, DEC-012)', () => {
  it('assigns Hero LOD0/LOD1 and secondary NPC LOD0/LOD1/LOD2 on Medium tier', () => {
    // Heroes: LOD0 < 8m, LOD1 >= 8m (never LOD2)
    expect(computeCharacterLod('hero', 'medium', 2.0, null)).toBe(0);
    expect(computeCharacterLod('hero', 'medium', 15.0, null)).toBe(1);

    // Secondary realistic NPCs: LOD0 < 4m, LOD1 4..12m, LOD2 > 12m
    expect(computeCharacterLod('npc', 'medium', 2.5, null)).toBe(0);
    expect(computeCharacterLod('npc', 'medium', 7.0, null)).toBe(1);
    expect(computeCharacterLod('passerby', 'medium', 16.0, null)).toBe(2);

    // Low tier caps Heroes to LOD1 and secondary characters to LOD1/LOD2
    expect(computeCharacterLod('hero', 'low', 1.0, null)).toBe(1);
    expect(computeCharacterLod('npc', 'low', 2.0, null)).toBe(1);
    expect(computeCharacterLod('passerby', 'low', 14.0, null)).toBe(2);

    // Ultra offline HQ export keeps all 10 realistic people at LOD0
    expect(computeCharacterLod('hero', 'ultra', 30.0, null)).toBe(0);
    expect(computeCharacterLod('passerby', 'ultra', 30.0, null)).toBe(0);
  });

  it('applies +/-0.75m hysteresis to prevent LOD popping near boundaries', () => {
    const thresholds = getLodThresholds('npc', 'medium');
    expect(thresholds.lod0To1).toBe(4.0);

    // Starting at LOD0, hovering slightly past 4.0m (4.4m < 4.75m) stays LOD0
    expect(computeCharacterLod('npc', 'medium', 4.4, 0)).toBe(0);
    // Crossing 4.75m switches to LOD1
    expect(computeCharacterLod('npc', 'medium', 4.9, 0)).toBe(1);
    // Stepping slightly back to 3.6m (> 3.25m) stays LOD1
    expect(computeCharacterLod('npc', 'medium', 3.6, 1)).toBe(1);
    // Stepping inside 3.25m switches cleanly back to LOD0
    expect(computeCharacterLod('npc', 'medium', 3.1, 1)).toBe(0);
  });

  it('manages all 10 realistic courtyard characters and toggles LOD mesh visibility', () => {
    const mgr = new CharacterLodManager();
    mgr.setTier('medium');

    const cast: Array<{ id: string; role: 'hero' | 'npc' | 'passerby'; x: number; z: number }> = [
      { id: 'NPC_Messenger', role: 'hero', x: 0, z: 2.0 },
      { id: 'NPC_Listener', role: 'hero', x: 0.5, z: 2.2 },
      { id: 'NPC_Carpenter', role: 'npc', x: 5.5, z: 0 },
      { id: 'NPC_Baker', role: 'npc', x: -6.0, z: 1.0 },
      { id: 'NPC_BasketWoman', role: 'npc', x: 0, z: 14.5 },
      { id: 'NPC_Washerwoman', role: 'npc', x: -13.0, z: 4.0 },
      { id: 'NPC_ChildA', role: 'npc', x: 3.0, z: 1.0 },
      { id: 'NPC_ChildB', role: 'npc', x: 8.5, z: 2.0 },
      { id: 'NPC_PasserbyA', role: 'passerby', x: 15.0, z: 1.0 },
      { id: 'NPC_PasserbyB', role: 'passerby', x: -15.5, z: -2.0 },
    ];

    const lod0Obj = new THREE.Group();
    const lod1Obj = new THREE.Group();
    const lod2Obj = new THREE.Group();

    for (const c of cast) {
      mgr.register({
        id: c.id,
        role: c.role,
        position: { x: c.x, y: 0, z: c.z },
      });
    }
    mgr.attachLodMesh('NPC_PasserbyA', 0, lod0Obj);
    mgr.attachLodMesh('NPC_PasserbyA', 1, lod1Obj);
    mgr.attachLodMesh('NPC_PasserbyA', 2, lod2Obj);

    mgr.update({ x: 0, y: 1.62, z: 0 });
    const summary = mgr.getSummary();
    expect(summary.total).toBe(10);
    expect(mgr.getLod('NPC_Messenger')).toBe(0);
    expect(mgr.getLod('NPC_Carpenter')).toBe(1);
    expect(mgr.getLod('NPC_PasserbyA')).toBe(2);

    // Verify visibility toggling on attached meshes
    expect(lod0Obj.visible).toBe(false);
    expect(lod1Obj.visible).toBe(false);
    expect(lod2Obj.visible).toBe(true);

    // Move camera right next to NPC_PasserbyA -> promotes to LOD0
    mgr.update({ x: 14.2, y: 1.62, z: 1.0 });
    expect(mgr.getLod('NPC_PasserbyA')).toBe(0);
    expect(lod0Obj.visible).toBe(true);
    expect(lod2Obj.visible).toBe(false);
  });
});
