/**
 * Asset Loader with Meshopt + KTX2 + Draco + Progressive Streaming (Bibel §2, §6, DEC-004)
 *
 * - Configures GLTFLoader with MeshoptDecoder, KTX2Loader (`/basis/`), and DRACOLoader (`/draco/`).
 * - Reports granular download/parse progress for the loading screen.
 * - Supports progressive tier streaming: loads the playable base tier first (<= 15 MB budget),
 *   then asynchronously upgrades textures/lightmaps/higher-tier GLBs in the background when
 *   the target tier differs from the base tier.
 */

import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { EngineRenderer } from './renderer';
import {
  parseSceneManifest,
  resolveEnvironmentAssetUrl,
  resolveLightmapBaseUrl,
  resolveSceneAssetUrl,
  type QualityTier,
  type SceneManifest,
} from './sceneManifest';

export interface AssetLoadProgress {
  phase: 'manifest' | 'environment' | 'lightmaps' | 'characters' | 'audio' | 'ready' | 'streaming';
  percent: number;
  loadedBytes: number;
  totalBytes: number;
  message: string;
}

export type ProgressCallback = (progress: AssetLoadProgress) => void;

export interface LoadedLightingMetadata {
  lightmapScale?: number;
  atlases?: Record<string, string[]>;
}

export class AssetLoader {
  private readonly gltfLoader: GLTFLoader;
  private readonly dracoLoader: DRACOLoader;
  private readonly ktx2Loader: KTX2Loader;
  private readonly textureLoader: THREE.TextureLoader;
  private readonly gltfCache = new Map<string, Promise<GLTF>>();
  private readonly textureCache = new Map<string, Promise<THREE.Texture>>();

  private ktx2Detected = false;

  constructor(_engineRenderer?: EngineRenderer) {
    this.gltfLoader = new GLTFLoader();

    // Meshopt decoder (Bibel §2 primary geometry compression)
    this.gltfLoader.setMeshoptDecoder(MeshoptDecoder);

    // KTX2 Basis Universal transcoder (served via Vite plugin at /basis/)
    this.ktx2Loader = new KTX2Loader();
    this.ktx2Loader.setTranscoderPath('/basis/');

    // Draco decoder (retained for legacy/innenhof.glb compatibility)
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath('/draco/');
    this.gltfLoader.setDRACOLoader(this.dracoLoader);

    this.textureLoader = new THREE.TextureLoader();
  }

  public initKtx2Support(engineRenderer: EngineRenderer): void {
    if (this.ktx2Detected) return;
    try {
      this.ktx2Loader.detectSupport(engineRenderer.getRawRenderer() as THREE.WebGLRenderer);
      this.gltfLoader.setKTX2Loader(this.ktx2Loader);
      this.ktx2Detected = true;
    } catch {
      // Renderer may be WebGPU or disposed; keep graceful fallback
    }
  }

  public async loadManifest(sceneId: string): Promise<SceneManifest> {
    const url = `/scenes/${sceneId}/scene.json`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Szene „${sceneId}“ konnte nicht geladen werden (HTTP ${res.status}).`);
    }
    const raw = await res.json();
    return parseSceneManifest(raw);
  }

  public loadGltf(
    url: string,
    onProgress?: (loaded: number, total: number) => void,
  ): Promise<GLTF> {
    const existing = this.gltfCache.get(url);
    if (existing) return existing;

    const promise = new Promise<GLTF>((resolve, reject) => {
      this.gltfLoader.load(
        url,
        (gltf) => resolve(gltf),
        (ev) => {
          if (onProgress) {
            onProgress(ev.loaded, ev.total || 0);
          }
        },
        (err) => {
          this.gltfCache.delete(url);
          reject(err);
        },
      );
    });
    this.gltfCache.set(url, promise);
    return promise;
  }

  public loadTexture(url: string, linear = false): Promise<THREE.Texture> {
    const cacheKey = `${url}|${linear ? 'lin' : 'srgb'}`;
    const existing = this.textureCache.get(cacheKey);
    if (existing) return existing;

    const isKtx2 = url.toLowerCase().endsWith('.ktx2');
    const promise = new Promise<THREE.Texture>((resolve, reject) => {
      const onLoad = (tex: THREE.Texture) => {
        tex.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
        resolve(tex);
      };
      if (isKtx2) {
        this.ktx2Loader.load(url, onLoad, undefined, (err) => {
          this.textureCache.delete(cacheKey);
          reject(err);
        });
      } else {
        this.textureLoader.load(url, onLoad, undefined, (err) => {
          this.textureCache.delete(cacheKey);
          reject(err);
        });
      }
    });

    this.textureCache.set(cacheKey, promise);
    return promise;
  }

  /**
   * Loads the initial playable base environment GLB (`low` first if target is `high` and
   * separate tier URLs exist, ensuring <= 15 MB time-to-playable per Bibel §6).
   */
  public async loadPlayableEnvironment(
    manifest: SceneManifest,
    targetTier: QualityTier,
    onProgress?: ProgressCallback,
  ): Promise<{ gltf: GLTF; loadedTier: QualityTier; needsUpgrade: boolean }> {
    const targetUrl = resolveEnvironmentAssetUrl(manifest, targetTier);
    const lowUrl = resolveEnvironmentAssetUrl(manifest, 'low');

    // If `low` and `targetTier` are distinct files, boot fast on `low` then stream `targetTier`
    const shouldStreamUpgrade = targetTier !== 'low' && lowUrl !== targetUrl;
    const initialTier: QualityTier = shouldStreamUpgrade ? 'low' : targetTier;
    const initialUrl = shouldStreamUpgrade ? lowUrl : targetUrl;

    onProgress?.({
      phase: 'environment',
      percent: 15,
      loadedBytes: 0,
      totalBytes: 0,
      message: 'Lade 3D-Hof…',
    });

    const gltf = await this.loadGltf(initialUrl, (loaded, total) => {
      const frac = total > 0 ? Math.min(1, loaded / total) : 0.5;
      onProgress?.({
        phase: 'environment',
        percent: Math.round(15 + frac * 55),
        loadedBytes: loaded,
        totalBytes: total,
        message: 'Lade 3D-Hof…',
      });
    });

    return {
      gltf,
      loadedTier: initialTier,
      needsUpgrade: shouldStreamUpgrade,
    };
  }

  /**
   * Loads baked UV1 lightmap atlases for the active tier if configured in `scene.json`.
   */
  public async loadLightMapsForTier(
    manifest: SceneManifest,
    tier: QualityTier,
  ): Promise<{
    metadata: LoadedLightingMetadata | null;
    textures: Map<string, THREE.Texture>;
  }> {
    const textures = new Map<string, THREE.Texture>();
    const lmBase = resolveLightmapBaseUrl(manifest, tier);
    if (!lmBase) {
      return { metadata: null, textures };
    }

    let metadata: LoadedLightingMetadata | null = null;
    if (manifest.environment.lightingConfig) {
      try {
        const cfgUrl = resolveSceneAssetUrl(manifest.id, manifest.environment.lightingConfig);
        const res = await fetch(cfgUrl);
        if (res.ok) {
          metadata = (await res.json()) as LoadedLightingMetadata;
        }
      } catch {
        metadata = null;
      }
    }

    const atlasNames = metadata?.atlases ? Object.keys(metadata.atlases) : [];
    const cleanBase = lmBase.endsWith('/') ? lmBase : `${lmBase}/`;

    await Promise.all(
      atlasNames.map(async (atlasName) => {
        try {
          const tex = await this.loadTexture(`${cleanBase}${atlasName}.ktx2`, true);
          tex.flipY = false;
          textures.set(atlasName, tex);
        } catch {
          // Lightmap file not yet produced by asset pipeline; continue gracefully
        }
      }),
    );

    return { metadata, textures };
  }

  public dispose(): void {
    this.dracoLoader.dispose();
    this.ktx2Loader.dispose();
    this.gltfCache.clear();
    this.textureCache.clear();
  }
}
