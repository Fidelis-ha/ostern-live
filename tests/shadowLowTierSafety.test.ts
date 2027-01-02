import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { applyStaticEnvLightmap } from '../src/engine/materials';
import { LightingSystem } from '../src/engine/lighting';
import type { EngineRenderer } from '../src/engine/renderer';

function createGroundMesh(): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(4, 4);
  geo.setAttribute('uv1', geo.getAttribute('uv').clone());
  const map = new THREE.DataTexture(new Uint8Array([200, 190, 175, 255]), 1, 1);
  const normalMap = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
  const mat = new THREE.MeshStandardMaterial({
    name: 'MAT_CourtyardPaving',
    map,
    normalMap,
    color: new THREE.Color(0xc4bcae),
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ENV_Ground';
  return mesh;
}

describe('WebGPURenderer low-tier ShadowNode safety', () => {
  it('omits dynamic ShadowNode on ENV_Ground when realtime shadows are disabled (prevents null depthTexture crash)', () => {
    const mesh = createGroundMesh();
    const lmTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    const sun = new THREE.DirectionalLight(0xfff5e6, 2.5);
    sun.castShadow = false;

    applyStaticEnvLightmap(mesh, lmTex, 1.0, true, {
      sunDirection: new THREE.Vector3(0.4, 0.8, 0.3),
      sunLight: sun,
      enableRealtimeShadow: false,
    });

    expect(mesh.receiveShadow).toBe(false);
    expect(mesh.castShadow).toBe(false);
    const mat = mesh.material as THREE.Material & {
      emissiveNode?: unknown;
      userData: { __staticEnvSrc?: { name: string; map: THREE.Texture | null } };
    };
    expect(mat.userData.__staticEnvSrc?.name).toBe('MAT_CourtyardPaving');
    expect(mat.userData.__staticEnvSrc?.map).toBeTruthy();

    // Switching to realtime shadows enabled preserves source textures and enables receiveShadow
    sun.castShadow = true;
    applyStaticEnvLightmap(mesh, lmTex, 1.0, true, {
      sunDirection: new THREE.Vector3(0.4, 0.8, 0.3),
      sunLight: sun,
      enableRealtimeShadow: true,
    });
    expect(mesh.receiveShadow).toBe(true);
    const matWithShadow = mesh.material as THREE.Material & {
      userData: { __staticEnvSrc?: { name: string; map: THREE.Texture | null } };
    };
    expect(matWithShadow.userData.__staticEnvSrc?.name).toBe('MAT_CourtyardPaving');
    expect(matWithShadow.userData.__staticEnvSrc?.map).toBeTruthy();

    // Switching back to low/blob disables receiveShadow cleanly again
    sun.castShadow = false;
    applyStaticEnvLightmap(mesh, lmTex, 1.0, true, {
      sunDirection: new THREE.Vector3(0.4, 0.8, 0.3),
      sunLight: sun,
      enableRealtimeShadow: false,
    });
    expect(mesh.receiveShadow).toBe(false);
  });

  it('disables shadow autoUpdate on blob mode and avoids manual shadow.map disposal on NodeMaterial renderers', () => {
    const scene = new THREE.Scene();
    const setShadowsEnabled = vi.fn();
    const fakeRenderer = {
      isSoftwareGl: false,
      supportsNodeMaterials: () => true,
      setShadowsEnabled,
    } as unknown as EngineRenderer;

    const lighting = new LightingSystem(scene, fakeRenderer);
    const mapDispose = vi.fn();
    lighting.sunLight.shadow.map = { dispose: mapDispose } as unknown as THREE.WebGLRenderTarget;

    // Resizing 1024 -> 2048 under WebGPURenderer must not manually dispose ShadowNode's render target
    lighting.applyShadowQuality('soft-2048', 4.0);
    expect(setShadowsEnabled).toHaveBeenLastCalledWith(true);
    expect(lighting.sunLight.castShadow).toBe(true);
    expect(lighting.sunLight.shadow.autoUpdate).toBe(true);
    expect(lighting.sunLight.shadow.mapSize.x).toBe(2048);
    expect(mapDispose).not.toHaveBeenCalled();

    // Switching to blob mode disables castShadow and shadow autoUpdate
    lighting.applyShadowQuality('blob', 0);
    expect(setShadowsEnabled).toHaveBeenLastCalledWith(false);
    expect(lighting.sunLight.castShadow).toBe(false);
    expect(lighting.sunLight.shadow.autoUpdate).toBe(false);
    expect(lighting.sunLight.shadow.needsUpdate).toBe(false);
  });
});
