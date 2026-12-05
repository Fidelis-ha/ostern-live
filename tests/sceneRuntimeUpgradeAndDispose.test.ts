import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EngineClock, SeededRng } from '../src/engine/clock';
import { disposeObject3D } from '../src/engine/dispose';
import { SceneRuntime } from '../src/engine/sceneRuntime';
import type { EngineRenderer } from '../src/engine/renderer';
import type { SceneManifest } from '../src/engine/sceneManifest';

function stubCanvasDom() {
  const fakeCtx = {
    createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: vi.fn(),
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
    createLinearGradient: () => ({ addColorStop: vi.fn() }),
    fillRect: vi.fn(),
    fillStyle: '',
  };
  vi.stubGlobal('document', {
    createElement: vi.fn(() => ({
      width: 0,
      height: 0,
      getContext: () => fakeCtx,
    })),
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function createStubRenderer(): EngineRenderer {
  return {
    isSoftwareGl: true,
    rendererString: 'test-stub',
    supportsNodeMaterials: () => false,
    getMaxAnisotropy: () => 4,
    setShadowsEnabled: vi.fn(),
    getRawRenderer: () => ({}) as unknown as THREE.WebGLRenderer,
  } as unknown as EngineRenderer;
}

function createManifest(): SceneManifest {
  return {
    id: 'test-scene',
    title: 'Test Scene',
    timeOfDay: '08:14',
    location: 'Jerusalem · Test',
    legacy: false,
    environment: {
      tiers: {
        low: 'env_low.glb',
        medium: 'env_med.glb',
        high: 'env_high.glb',
      },
      hdri: '../../shared/hdri/morning.hdr',
      sun: { direction: [0, 1, 0], intensity: 2.0, color: '#fff6ea' },
    },
    characters: [],
    zones: [{ id: 'ZoneA', poi: 'POI_A', radius: 3.5 }],
    audio: { voices: 'audio/voices_manifest.json' },
    player: { spawn: 'SPAWN_Player', eyeHeight: 1.62 },
  };
}

function makeEnvGroup(name: string) {
  const root = new THREE.Group();
  root.name = name;
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  const mat = new THREE.MeshStandardMaterial({ map: tex });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = `ENV_${name}`;
  root.add(mesh);
  return { root, geo, mat, tex };
}

describe('disposeObject3D & SceneRuntime tier upgrade / disposal (Review H2 & H3)', () => {
  it('disposes geometries, materials, and owned textures while respecting skipTextures (Review H3)', () => {
    const sharedTex = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
    const ownedTex = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1);
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ map: ownedTex, envMap: sharedTex });
    const mesh = new THREE.Mesh(geo, mat);

    const geoSpy = vi.spyOn(geo, 'dispose');
    const matSpy = vi.spyOn(mat, 'dispose');
    const ownedSpy = vi.spyOn(ownedTex, 'dispose');
    const sharedSpy = vi.spyOn(sharedTex, 'dispose');

    disposeObject3D(mesh, new Set([sharedTex]));

    expect(geoSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);
    expect(ownedSpy).toHaveBeenCalledTimes(1);
    expect(sharedSpy).not.toHaveBeenCalled();

    sharedTex.dispose();
  });

  it('swaps low-tier GLB to high-tier GLB in streamUpgradeInBackground and disposes old resources (Review H2 & H3)', async () => {
    stubCanvasDom();
    const clock = new EngineClock({ mode: 'fixed-step', fixedStepSec: 1 / 60 });
    const rng = new SeededRng(42);
    const runtime = new SceneRuntime(createStubRenderer(), clock, rng);

    const manifest = createManifest();
    const lowEnv = makeEnvGroup('LowEnv');
    const highEnv = makeEnvGroup('HighEnv');

    const lowGeoSpy = vi.spyOn(lowEnv.geo, 'dispose');
    const lowMatSpy = vi.spyOn(lowEnv.mat, 'dispose');
    const lowTexSpy = vi.spyOn(lowEnv.tex, 'dispose');

    vi.spyOn(runtime.assetLoader, 'loadManifest').mockResolvedValue(manifest);
    vi.spyOn(runtime.lighting, 'loadEnvironmentHdri').mockResolvedValue(null);
    vi.spyOn(runtime.lighting, 'buildWaterReflectionProbes').mockResolvedValue(undefined);
    vi.spyOn(runtime.assetLoader, 'loadLightMapsForTier').mockResolvedValue({
      metadata: null,
      textures: new Map(),
    });

    const loadGltfSpy = vi
      .spyOn(runtime.assetLoader, 'loadGltf')
      .mockImplementation(async (url: string) => {
        if (url.endsWith('env_low.glb')) {
          return { scene: lowEnv.root, animations: [] } as never;
        }
        if (url.endsWith('env_high.glb')) {
          return { scene: highEnv.root, animations: [] } as never;
        }
        throw new Error(`Unexpected GLB URL: ${url}`);
      });

    const upgradedCallback = vi.fn();
    runtime.setOnEnvironmentUpgraded(upgradedCallback);

    await runtime.loadScene('test-scene', 'high');

    await vi.waitFor(() => {
      expect(upgradedCallback).toHaveBeenCalledWith(manifest, 'high');
    });

    expect(loadGltfSpy).toHaveBeenCalledWith(
      '/scenes/test-scene/env_low.glb',
      expect.any(Function),
      'test-scene',
    );
    expect(loadGltfSpy).toHaveBeenCalledWith(
      '/scenes/test-scene/env_high.glb',
      undefined,
      'test-scene',
    );
    expect(runtime.environmentRoot).toBe(highEnv.root);
    expect(runtime.getLoadedEnvironmentUrl()).toBe('/scenes/test-scene/env_high.glb');

    expect(lowGeoSpy).toHaveBeenCalledTimes(1);
    expect(lowMatSpy).toHaveBeenCalledTimes(1);
    expect(lowTexSpy).toHaveBeenCalledTimes(1);

    const highGeoSpy = vi.spyOn(highEnv.geo, 'dispose');
    const highMatSpy = vi.spyOn(highEnv.mat, 'dispose');
    runtime.dispose();
    expect(highGeoSpy).toHaveBeenCalledTimes(1);
    expect(highMatSpy).toHaveBeenCalledTimes(1);
  });

  it('aborts and disposes stale background upgrade when runtime is disposed mid-flight (Review H2)', async () => {
    stubCanvasDom();
    const clock = new EngineClock({ mode: 'fixed-step', fixedStepSec: 1 / 60 });
    const rng = new SeededRng(42);
    const runtime = new SceneRuntime(createStubRenderer(), clock, rng);
    const manifest = createManifest();

    const lowEnv = makeEnvGroup('LowEnv2');
    const staleHighEnv = makeEnvGroup('StaleHighEnv');
    const staleGeoSpy = vi.spyOn(staleHighEnv.geo, 'dispose');

    let resolveHigh!: (val: unknown) => void;
    const highPromise = new Promise((r) => {
      resolveHigh = r;
    });

    vi.spyOn(runtime.assetLoader, 'loadManifest').mockResolvedValue(manifest);
    vi.spyOn(runtime.lighting, 'loadEnvironmentHdri').mockResolvedValue(null);
    vi.spyOn(runtime.lighting, 'buildWaterReflectionProbes').mockResolvedValue(undefined);
    vi.spyOn(runtime.assetLoader, 'loadLightMapsForTier').mockResolvedValue({
      metadata: null,
      textures: new Map(),
    });
    vi.spyOn(runtime.assetLoader, 'loadGltf').mockImplementation(async (url: string) => {
      if (url.endsWith('env_low.glb')) {
        return { scene: lowEnv.root, animations: [] } as never;
      }
      return (await highPromise) as never;
    });

    const upgradedCallback = vi.fn();
    runtime.setOnEnvironmentUpgraded(upgradedCallback);

    await runtime.loadScene('test-scene', 'high');
    runtime.dispose();
    resolveHigh({ scene: staleHighEnv.root, animations: [] });

    await new Promise((r) => setTimeout(r, 20));
    expect(upgradedCallback).not.toHaveBeenCalled();
    expect(staleGeoSpy).toHaveBeenCalledTimes(1);
  });
});
