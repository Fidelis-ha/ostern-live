/**
 * Safe GPU / JS Resource Disposal Helpers for Three.js Scene Graphs (Review H3)
 *
 * Traverses an Object3D subtree, disposes geometries (including BVH boundsTrees),
 * materials, and owned textures while protecting shared/cached textures passed in
 * `skipTextures` (e.g. LightingSystem probes or AssetLoader shared assets).
 */

import * as THREE from 'three';

const MATERIAL_TEXTURE_SLOTS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'lightMap',
  'bumpMap',
  'alphaMap',
  'displacementMap',
  'envMap',
  'clearcoatMap',
  'clearcoatNormalMap',
  'clearcoatRoughnessMap',
  'sheenColorMap',
  'sheenRoughnessMap',
  'specularMap',
  'specularIntensityMap',
  'specularColorMap',
  'transmissionMap',
  'thicknessMap',
  'iridescenceMap',
  'iridescenceThicknessMap',
  'anisotropyMap',
  'matcap',
  'gradientMap',
] as const;

export function disposeMaterialResources(
  material: THREE.Material,
  skipTextures?: ReadonlySet<THREE.Texture>,
  disposedTextures?: Set<THREE.Texture>,
): void {
  const rec = material as unknown as Record<string, unknown>;
  for (const slot of MATERIAL_TEXTURE_SLOTS) {
    const val = rec[slot];
    if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
      const tex = val as THREE.Texture;
      if (!skipTextures?.has(tex) && !disposedTextures?.has(tex)) {
        tex.dispose();
        disposedTextures?.add(tex);
      }
      rec[slot] = null;
    }
  }
  material.dispose();
}

export function disposeObject3D(
  root: THREE.Object3D,
  skipTextures?: ReadonlySet<THREE.Texture>,
): { geometries: number; materials: number; textures: number } {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const disposedTextures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const renderable = obj as THREE.Mesh | THREE.Points | THREE.Line;
    if (renderable.geometry) {
      geometries.add(renderable.geometry);
    }
    const mat = renderable.material;
    if (Array.isArray(mat)) {
      for (const m of mat) {
        if (m) materials.add(m);
      }
    } else if (mat) {
      materials.add(mat);
    }
  });

  for (const geo of geometries) {
    const bvhGeo = geo as THREE.BufferGeometry & { disposeBoundsTree?: () => void };
    if (typeof bvhGeo.disposeBoundsTree === 'function') {
      try {
        bvhGeo.disposeBoundsTree();
      } catch {
        // ignore if no boundsTree attached
      }
    }
    geo.dispose();
  }

  for (const mat of materials) {
    disposeMaterialResources(mat, skipTextures, disposedTextures);
  }

  return {
    geometries: geometries.size,
    materials: materials.size,
    textures: disposedTextures.size,
  };
}
