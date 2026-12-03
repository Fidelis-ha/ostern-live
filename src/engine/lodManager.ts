/**
 * Distance-Based LOD Manager for all 10 Realistic Characters (Bibel §6 & DEC-012)
 *
 * Budget rules:
 * - Heroes (`role === 'hero'`, e.g. NPC_Messenger, NPC_Listener):
 *   - Ultra / High: LOD0
 *   - Medium: LOD0 (< 8 m) / LOD1 (>= 8 m)
 *   - Low: LOD1
 * - Secondary realistic characters (`role === 'npc' | 'passerby'`):
 *   - Ultra: LOD0 everywhere
 *   - High: LOD0 (< 10 m) / LOD1 (>= 10 m)
 *   - Medium: LOD0 (< 4 m) / LOD1 (4–12 m) / LOD2 (> 12 m)
 *   - Low: LOD1 (< 10 m) / LOD2 (>= 10 m)
 * - Animals (`role === 'animal'`):
 *   - Ultra / High: LOD0
 *   - Medium: LOD0 (< 6 m) / LOD1 (>= 6 m)
 *   - Low: LOD1 (< 10 m) / LOD2 (>= 10 m)
 *
 * Hysteresis (±0.75 m) prevents LOD popping when the player hovers near a boundary.
 */

import type * as THREE from 'three';
import type { CharacterRole, RenderQualityTier } from './sceneManifest';

export type LodLevel = 0 | 1 | 2;

export interface LodThresholds {
  lod0To1: number;
  lod1To2: number;
  minLevel: LodLevel;
  maxLevel: LodLevel;
}

export interface ManagedCharacterLod {
  id: string;
  role: CharacterRole;
  position: { x: number; y: number; z: number };
  currentLod: LodLevel;
  /** Optional Three.js root meshes per LOD level (when separate LOD GLBs are loaded). */
  lodMeshes?: Partial<Record<LodLevel, THREE.Object3D>>;
  /** Fallback single mesh root (legacy embedded GLB). */
  root?: THREE.Object3D;
}

const HYSTERESIS_M = 0.75;

export function getLodThresholds(
  role: CharacterRole,
  tier: RenderQualityTier,
): LodThresholds {
  if (tier === 'ultra') {
    return { lod0To1: Infinity, lod1To2: Infinity, minLevel: 0, maxLevel: 0 };
  }

  if (role === 'hero') {
    if (tier === 'low') {
      return { lod0To1: 0, lod1To2: Infinity, minLevel: 1, maxLevel: 1 };
    }
    if (tier === 'high') {
      return { lod0To1: Infinity, lod1To2: Infinity, minLevel: 0, maxLevel: 0 };
    }
    // Medium: Heroes LOD0 near / LOD1 far
    return { lod0To1: 8.0, lod1To2: Infinity, minLevel: 0, maxLevel: 1 };
  }

  if (role === 'animal') {
    if (tier === 'low') {
      return { lod0To1: 0, lod1To2: 10.0, minLevel: 1, maxLevel: 2 };
    }
    if (tier === 'high') {
      return { lod0To1: 12.0, lod1To2: Infinity, minLevel: 0, maxLevel: 1 };
    }
    return { lod0To1: 6.0, lod1To2: 14.0, minLevel: 0, maxLevel: 2 };
  }

  // Realistic secondary characters (`npc` & `passerby`) per Bibel §6 & DEC-012
  if (tier === 'low') {
    return { lod0To1: 0, lod1To2: 10.0, minLevel: 1, maxLevel: 2 };
  }
  if (tier === 'high') {
    return { lod0To1: 10.0, lod1To2: 20.0, minLevel: 0, maxLevel: 1 };
  }
  // Medium: LOD0 < 4m, LOD1 4..12m, LOD2 > 12m (reaches <= 3k beyond 15m)
  return { lod0To1: 4.0, lod1To2: 12.0, minLevel: 0, maxLevel: 2 };
}

/**
 * Pure LOD level computation with hysteresis to prevent popping.
 */
export function computeCharacterLod(
  role: CharacterRole,
  tier: RenderQualityTier,
  distanceM: number,
  previousLod: LodLevel | null = null,
): LodLevel {
  const cfg = getLodThresholds(role, tier);
  let target: LodLevel;

  if (previousLod === null) {
    if (distanceM < cfg.lod0To1) target = 0;
    else if (distanceM < cfg.lod1To2) target = 1;
    else target = 2;
  } else {
    target = previousLod;
    if (previousLod === 0) {
      if (distanceM > cfg.lod0To1 + HYSTERESIS_M) {
        target = distanceM > cfg.lod1To2 + HYSTERESIS_M ? 2 : 1;
      }
    } else if (previousLod === 1) {
      if (distanceM < cfg.lod0To1 - HYSTERESIS_M) {
        target = 0;
      } else if (distanceM > cfg.lod1To2 + HYSTERESIS_M) {
        target = 2;
      }
    } else {
      // previousLod === 2
      if (distanceM < cfg.lod0To1 - HYSTERESIS_M) {
        target = 0;
      } else if (distanceM < cfg.lod1To2 - HYSTERESIS_M) {
        target = 1;
      }
    }
  }

  if (target < cfg.minLevel) return cfg.minLevel;
  if (target > cfg.maxLevel) return cfg.maxLevel;
  return target;
}

export interface LodSummary {
  lod0: number;
  lod1: number;
  lod2: number;
  total: number;
}

export class CharacterLodManager {
  private entries = new Map<string, ManagedCharacterLod>();
  private tier: RenderQualityTier = 'medium';

  public setTier(tier: RenderQualityTier): void {
    this.tier = tier;
  }

  public getTier(): RenderQualityTier {
    return this.tier;
  }

  public register(entry: Omit<ManagedCharacterLod, 'currentLod'>): void {
    const initialLod = computeCharacterLod(entry.role, this.tier, 5.0, null);
    this.entries.set(entry.id, {
      ...entry,
      currentLod: initialLod,
    });
    this.applyMeshVisibility(this.entries.get(entry.id)!);
  }

  public attachLodMesh(id: string, level: LodLevel, obj: THREE.Object3D): void {
    const entry = this.entries.get(id);
    if (!entry) return;
    if (!entry.lodMeshes) entry.lodMeshes = {};
    entry.lodMeshes[level] = obj;
    this.applyMeshVisibility(entry);
  }

  public updatePosition(id: string, x: number, y: number, z: number): void {
    const entry = this.entries.get(id);
    if (!entry) return;
    entry.position.x = x;
    entry.position.y = y;
    entry.position.z = z;
  }

  public getLod(id: string): LodLevel | undefined {
    return this.entries.get(id)?.currentLod;
  }

  public clear(): void {
    this.entries.clear();
  }

  /**
   * Re-evaluates LODs for all registered characters relative to camera world position.
   * Returns number of LOD transitions performed this tick.
   */
  public update(cameraPos: { x: number; y: number; z: number }): number {
    let transitions = 0;
    for (const entry of this.entries.values()) {
      if (entry.root) {
        entry.position.x = entry.root.position.x;
        entry.position.y = entry.root.position.y;
        entry.position.z = entry.root.position.z;
      }
      const dx = entry.position.x - cameraPos.x;
      const dz = entry.position.z - cameraPos.z;
      const dist = Math.hypot(dx, dz);

      const nextLod = computeCharacterLod(
        entry.role,
        this.tier,
        dist,
        entry.currentLod,
      );
      if (nextLod !== entry.currentLod) {
        entry.currentLod = nextLod;
        transitions += 1;
        this.applyMeshVisibility(entry);
      }
    }
    return transitions;
  }

  public getSummary(): LodSummary {
    let lod0 = 0;
    let lod1 = 0;
    let lod2 = 0;
    for (const entry of this.entries.values()) {
      if (entry.currentLod === 0) lod0 += 1;
      else if (entry.currentLod === 1) lod1 += 1;
      else lod2 += 1;
    }
    return { lod0, lod1, lod2, total: this.entries.size };
  }

  private applyMeshVisibility(entry: ManagedCharacterLod): void {
    const meshes = entry.lodMeshes;
    if (!meshes) return;
    // Choose exact LOD mesh or closest available fallback so character is never invisible
    const chosenLevel: LodLevel =
      meshes[entry.currentLod] !== undefined
        ? entry.currentLod
        : entry.currentLod === 2
          ? meshes[1]
            ? 1
            : 0
          : entry.currentLod === 1
            ? meshes[0]
              ? 0
              : 2
            : meshes[1]
              ? 1
              : 2;

    for (const lvl of [0, 1, 2] as const) {
      const m = meshes[lvl];
      if (m) {
        m.visible = lvl === chosenLevel;
      }
    }
  }
}
