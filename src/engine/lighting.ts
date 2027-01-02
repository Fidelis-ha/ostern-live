/**
 * Documentary Daylight Lighting, Local Shadow Frustum, L2-SH LightProbe & Reflection Probes
 * (Bibel §7, DEC-004, DEC-013)
 *
 * - Dedicated local real-time sun shadow frustum (1024x1024 Medium / 2048 High / 4096 Ultra,
 *   3–4 m radius) that dynamically tracks the closest dialogue character or player for crisp
 *   facial self-shadowing (headscarf edge, eye sockets, nose) and ground shadowcatcher.
 * - L2 Spherical Harmonics LightProbe (9 RGB coefficients from scene.json / lighting.json or
 *   calibrated courtyard daylight fallback) for natural bounce lighting on characters & props.
 * - Local Reflection Probes (CubeMap / PMREM) positioned at reflective water surfaces
 *   (WaterTrough, CourtyardWell) so bright sky vs. shaded limestone wall reflect realistically.
 * - Blob contact shadows under characters in `low` tier (`shadowMode === 'blob'`).
 */

import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { EngineRenderer } from './renderer';
import type {
  ReflectionProbeConfig,
  SceneManifest,
  Vec3Tuple,
} from './sceneManifest';
import { resolveSceneAssetUrl } from './sceneManifest';
import type { ShadowQualityMode } from './quality';

/** Calibrated neutral spring Jerusalem courtyard L2-SH fallback (from spike/lighting.json). */
const DEFAULT_COURTYARD_SH: Vec3Tuple[] = [
  [1.54794, 1.70709, 1.90249],
  [-0.1359, 0.07366, 0.40372],
  [-0.21412, -0.23603, -0.23777],
  [0.64873, 0.72136, 0.73454],
  [0.40459, 0.47321, 0.51971],
  [-0.12923, -0.1517, -0.16654],
  [-0.41316, -0.44968, -0.43364],
  [-0.26708, -0.29504, -0.30375],
  [0.37429, 0.41639, 0.43471],
];

const _focusVec = new THREE.Vector3();

export class LightingSystem {
  public readonly sunLight: THREE.DirectionalLight;
  public readonly sunTarget: THREE.Object3D;
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly wallBounceLight: THREE.DirectionalLight;
  public readonly lightProbe: THREE.LightProbe;

  public readonly sunDirection = new THREE.Vector3(0.4, 0.8, 0.3).normalize();
  private readonly sunDistance = 16.0;
  private shadowFrustumRadius = 3.5;
  private shadowMode: ShadowQualityMode = 'local-1024';

  private envTexture: THREE.Texture | null = null;
  private reflectionProbes = new Map<string, THREE.Texture>();
  private blobShadowTex: THREE.CanvasTexture | null = null;
  private blobShadows = new Map<string, THREE.Mesh>();
  private disposableTargets: Array<{ dispose: () => void }> = [];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly engineRenderer: EngineRenderer,
  ) {
    // 1. Neutral cool-sky / warm-limestone hemisphere fill (active on dynamic PROP_*, NPC_*, ANIMAL_*)
    // Static ENV_* meshes with baked UV1 lightmaps disable real-time lights via lights([]) in TSL.
    this.hemiLight = new THREE.HemisphereLight(0xb8d4ed, 0x9e8f7b, 0.54);
    this.scene.add(this.hemiLight);

    // 2. Dedicated local real-time sun shadow frustum (follows nearest dialogue character / player)
    this.sunLight = new THREE.DirectionalLight(0xfff5e6, 2.6);
    this.sunTarget = new THREE.Object3D();
    this.sunTarget.position.set(0, 1.2, 4.0);
    this.scene.add(this.sunTarget);
    this.sunLight.target = this.sunTarget;

    this.sunLight.position
      .copy(this.sunTarget.position)
      .addScaledVector(this.sunDirection, this.sunDistance);

    this.sunLight.castShadow = !this.engineRenderer.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 1.0;
    this.sunLight.shadow.camera.far = 36.0;
    this.applyShadowFrustumRadius(this.shadowFrustumRadius);
    // Tight bias tuned for face self-shadowing (headscarf, eye sockets, nose) without peter-panning
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.018;
    this.scene.add(this.sunLight);

    // 3. Subtle limestone courtyard bounce fill (prevents crushed dark backsides without flattening contrast)
    this.wallBounceLight = new THREE.DirectionalLight(0xc9d2dd, 0.2);
    this.wallBounceLight.position.set(-7.5, 4.5, -2.0);
    this.scene.add(this.wallBounceLight);

    // 4. L2 Spherical Harmonics LightProbe for indirect GI on characters & dynamic PROP_*
    this.lightProbe = new THREE.LightProbe(this.buildSH3(DEFAULT_COURTYARD_SH), 0.42);
    this.scene.add(this.lightProbe);
  }

  public configureFromManifest(manifest: SceneManifest): void {
    const sunCfg = manifest.environment.sun;
    // scene.json direction points FROM sun toward ground (e.g. [-0.4, -0.8, -0.3])
    // Invert so sunDirection points FROM target TOWARD the sun in the sky.
    const rawDir = new THREE.Vector3(
      sunCfg.direction[0],
      sunCfg.direction[1],
      sunCfg.direction[2],
    );
    if (rawDir.y < 0) {
      rawDir.negate();
    }
    if (rawDir.lengthSq() > 1e-6) {
      this.sunDirection.copy(rawDir.normalize());
    }

    this.sunLight.color.set(sunCfg.color);
    // Calibrate dynamic sun key against LightProbe & HemisphereLight so props/characters match baked courtyard contrast
    this.sunLight.intensity = manifest.legacy
      ? Math.min(2.6, sunCfg.intensity * 0.78)
      : Math.min(2.9, sunCfg.intensity * 0.78);

    if (manifest.environment.lightProbeSH && manifest.environment.lightProbeSH.length === 9) {
      this.lightProbe.sh.copy(this.buildSH3(manifest.environment.lightProbeSH));
      this.lightProbe.intensity = 0.48;
    }

    this.updateShadowFocus(this.sunTarget.position);
  }

  /**
   * Loads the scene HDRI (or procedural RoomEnvironment fallback) into `scene.environment`
   * via PMREMGenerator.
   */
  public async loadEnvironmentHdri(manifest: SceneManifest): Promise<void> {
    const hdriUrl = resolveSceneAssetUrl(manifest.id, manifest.environment.hdri);
    const raw = this.engineRenderer.getRawRenderer();

    // PMREMGenerator works on both WebGLRenderer and WebGPURenderer (via THREE.PMREMGenerator for GL)
    if (!this.engineRenderer.supportsNodeMaterials()) {
      const glRenderer = raw as THREE.WebGLRenderer;
      const pmrem = new THREE.PMREMGenerator(glRenderer);
      try {
        if (hdriUrl.toLowerCase().endsWith('.hdr')) {
          pmrem.compileEquirectangularShader();
          const hdrTex = await new RGBELoader().loadAsync(hdriUrl);
          const envRT = pmrem.fromEquirectangular(hdrTex);
          this.setSceneEnvironment(envRT.texture, envRT);
          hdrTex.dispose();
        } else {
          const fallbackRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
          this.setSceneEnvironment(fallbackRT.texture, fallbackRT);
        }
      } catch (err) {
        console.warn('[LightingSystem] HDRI load failed, using RoomEnvironment fallback:', err);
        const fallbackRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
        this.setSceneEnvironment(fallbackRT.texture, fallbackRT);
      } finally {
        pmrem.dispose();
      }
      return;
    }

    // WebGPURenderer path: load equirectangular HDR directly (WebGPURenderer handles PMREM internally)
    try {
      if (hdriUrl.toLowerCase().endsWith('.hdr')) {
        const hdrTex = await new RGBELoader().loadAsync(hdriUrl);
        hdrTex.mapping = THREE.EquirectangularReflectionMapping;
        this.setSceneEnvironment(hdrTex, hdrTex);
      }
    } catch (err) {
      console.warn('[LightingSystem] WebGPU HDRI fallback:', err);
    }
  }

  /**
   * Builds local baked or runtime-captured Environment Reflection Probes (CubeMap / PMREM)
   * at water positions (`WaterTrough`, `CourtyardWell`) per Bibel §7 & DEC-013.
   */
  public async buildWaterReflectionProbes(
    manifest: SceneManifest,
    sceneRoot: THREE.Object3D,
  ): Promise<Map<string, THREE.Texture>> {
    const configs: ReflectionProbeConfig[] = manifest.environment.reflectionProbes ?? [
      { id: 'WaterTrough', poi: 'WaterTrough_Surface', position: [1.15, 0.95, 4.15], resolution: 128 },
      { id: 'CourtyardWell', poi: 'CourtyardWell_Water', position: [-0.15, 1.05, -1.85], resolution: 128 },
    ];

    const texLoader = new THREE.TextureLoader();

    for (const cfg of configs) {
      // 1. If a baked probe texture is supplied in scene.json, load it directly
      if (cfg.texture) {
        try {
          const url = resolveSceneAssetUrl(manifest.id, cfg.texture);
          if (url.toLowerCase().endsWith('.hdr')) {
            const tex = await new RGBELoader().loadAsync(url);
            tex.mapping = THREE.EquirectangularReflectionMapping;
            tex.needsUpdate = true;
            this.reflectionProbes.set(cfg.id, tex);
            this.disposableTargets.push(tex);
            continue;
          }
          const tex = await texLoader.loadAsync(url);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.mapping = THREE.EquirectangularReflectionMapping;
          tex.needsUpdate = true;
          this.reflectionProbes.set(cfg.id, tex);
          this.disposableTargets.push(tex);
          continue;
        } catch (err) {
          console.warn(`[LightingSystem] Failed to load baked reflection probe ${cfg.id}:`, err);
        }
      }

      // 2. Otherwise capture a real local CubeCamera probe right at the water surface
      //    (on classic WebGLRenderer; on WebGPURenderer share calibrated HDRI envMap)
      if (!this.engineRenderer.supportsNodeMaterials() && !this.engineRenderer.isSoftwareGl) {
        try {
          const pos = new THREE.Vector3();
          const poiNode = cfg.poi ? sceneRoot.getObjectByName(cfg.poi) : null;
          if (poiNode) {
            poiNode.getWorldPosition(pos);
            pos.y += 0.25;
          } else if (cfg.position) {
            pos.set(cfg.position[0], cfg.position[1], cfg.position[2]);
          }

          const res = cfg.resolution ?? 128;
          const cubeRT = new THREE.WebGLCubeRenderTarget(res, {
            generateMipmaps: true,
            minFilter: THREE.LinearMipmapLinearFilter,
            type: THREE.HalfFloatType,
          });
          const cubeCam = new THREE.CubeCamera(0.15, 65, cubeRT);
          cubeCam.position.copy(pos);

          const glRenderer = this.engineRenderer.getRawRenderer() as THREE.WebGLRenderer;
          cubeCam.update(glRenderer, this.scene);

          const pmrem = new THREE.PMREMGenerator(glRenderer);
          const pmremRT = pmrem.fromCubemap(cubeRT.texture);
          pmrem.dispose();
          cubeRT.dispose();

          this.reflectionProbes.set(cfg.id, pmremRT.texture);
          this.disposableTargets.push(pmremRT);
          continue;
        } catch (err) {
          console.warn(`[LightingSystem] Local CubeCamera capture skipped for ${cfg.id}:`, err);
        }
      }

      // Fallback: share scene environment map
      if (this.envTexture) {
        this.reflectionProbes.set(cfg.id, this.envTexture);
      }
    }

    return this.reflectionProbes;
  }

  public getReflectionProbe(id: string): THREE.Texture | null {
    return this.reflectionProbes.get(id) ?? this.envTexture;
  }

  /**
   * Applies Bibel §6 shadow quality mode (blob / local-1024 / soft-2048 / ultra-4096).
   */
  public applyShadowQuality(mode: ShadowQualityMode, frustumRadius = 3.5): void {
    this.shadowMode = mode;
    this.shadowFrustumRadius = frustumRadius;

    const enableRealtimeShadow =
      mode !== 'blob' && !this.engineRenderer.isSoftwareGl;

    this.engineRenderer.setShadowsEnabled(enableRealtimeShadow);
    this.sunLight.castShadow = enableRealtimeShadow;
    this.sunLight.shadow.autoUpdate = enableRealtimeShadow;
    this.sunLight.shadow.needsUpdate = enableRealtimeShadow;

    if (enableRealtimeShadow) {
      const size =
        mode === 'ultra-4096' ? 4096 : mode === 'soft-2048' ? 2048 : 1024;
      if (
        this.sunLight.shadow.mapSize.x !== size ||
        this.sunLight.shadow.mapSize.y !== size
      ) {
        this.sunLight.shadow.mapSize.set(size, size);
        // Classic WebGLRenderer needs manual shadow map disposal to reallocate;
        // WebGPURenderer's ShadowNode owns & resizes its shadowMap render target itself.
        if (!this.engineRenderer.supportsNodeMaterials()) {
          this.sunLight.shadow.map?.dispose();
          this.sunLight.shadow.map = null;
        }
      }
      this.applyShadowFrustumRadius(frustumRadius);
    }

    // Toggle blob shadows for `low` tier or Software WebGL
    const showBlobs = !enableRealtimeShadow;
    for (const blob of this.blobShadows.values()) {
      blob.visible = showBlobs;
    }
  }

  /**
   * Moves the dedicated 3–4 m real-time sun shadow frustum smoothly to center on the
   * nearest active dialogue character (or player), snapped to shadow texels to prevent shimmer.
   */
  public updateShadowFocus(targetWorldPos: THREE.Vector3): void {
    if (!this.sunLight.castShadow) return;

    // Texel-snap target in XZ to prevent shadow edge crawling during walking
    const texelSize = (this.shadowFrustumRadius * 2) / Math.max(256, this.sunLight.shadow.mapSize.x);
    _focusVec.set(
      Math.round(targetWorldPos.x / texelSize) * texelSize,
      Math.max(0.5, targetWorldPos.y),
      Math.round(targetWorldPos.z / texelSize) * texelSize,
    );

    this.sunTarget.position.copy(_focusVec);
    this.sunTarget.updateMatrixWorld();
    this.sunLight.position
      .copy(_focusVec)
      .addScaledVector(this.sunDirection, this.sunDistance);
  }

  /** Registers a soft radial blob shadow disc beneath a character for `low` tier. */
  public registerBlobShadow(characterId: string, worldPos: THREE.Vector3): void {
    if (!this.blobShadowTex) {
      this.blobShadowTex = this.createBlobShadowTexture();
    }
    const existing = this.blobShadows.get(characterId);
    if (existing) {
      existing.position.set(worldPos.x, 0.02, worldPos.z);
      return;
    }

    const geo = new THREE.CircleGeometry(0.46, 20);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: this.blobShadowTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const disc = new THREE.Mesh(geo, mat);
    disc.name = `BlobShadow_${characterId}`;
    disc.position.set(worldPos.x, 0.02, worldPos.z);
    disc.visible = this.shadowMode === 'blob' || this.engineRenderer.isSoftwareGl;
    this.scene.add(disc);
    this.blobShadows.set(characterId, disc);
  }

  public updateBlobShadowPosition(characterId: string, x: number, z: number): void {
    const disc = this.blobShadows.get(characterId);
    if (disc) {
      disc.position.set(x, 0.02, z);
    }
  }

  /** Returns textures owned by LightingSystem so scene disposal never double-disposes them. */
  public getProtectedTextures(): Set<THREE.Texture> {
    const owned = new Set<THREE.Texture>();
    if (this.envTexture) owned.add(this.envTexture);
    if (this.blobShadowTex) owned.add(this.blobShadowTex);
    for (const tex of this.reflectionProbes.values()) {
      owned.add(tex);
    }
    return owned;
  }

  /** Disposes scene-specific HDRI, reflection probes, and blob shadows on scene switch. */
  public clearSceneResources(): void {
    for (const t of this.disposableTargets) {
      t.dispose();
    }
    this.disposableTargets = [];
    this.reflectionProbes.clear();
    this.envTexture = null;
    this.scene.environment = null;
    for (const disc of this.blobShadows.values()) {
      this.scene.remove(disc);
      disc.geometry.dispose();
      (disc.material as THREE.Material).dispose();
    }
    this.blobShadows.clear();
  }

  public dispose(): void {
    this.clearSceneResources();
    this.blobShadowTex?.dispose();
    this.blobShadowTex = null;
  }

  private setSceneEnvironment(tex: THREE.Texture, disposable: { dispose: () => void }): void {
    this.envTexture = tex;
    this.scene.environment = tex;
    this.scene.environmentIntensity = 0.42;
    this.disposableTargets.push(disposable);
  }

  private applyShadowFrustumRadius(radius: number): void {
    const r = Math.max(2.5, Math.min(8.0, radius));
    const cam = this.sunLight.shadow.camera;
    cam.left = -r;
    cam.right = r;
    cam.top = r;
    cam.bottom = -r;
    cam.updateProjectionMatrix();
  }

  private buildSH3(coeffs: Vec3Tuple[]): THREE.SphericalHarmonics3 {
    const sh = new THREE.SphericalHarmonics3();
    for (let i = 0; i < Math.min(9, coeffs.length); i++) {
      sh.coefficients[i].set(coeffs[i][0], coeffs[i][1], coeffs[i][2]);
    }
    return sh;
  }

  private createBlobShadowTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, 'rgba(20, 16, 12, 0.85)');
    g.addColorStop(0.55, 'rgba(20, 16, 12, 0.35)');
    g.addColorStop(1, 'rgba(20, 16, 12, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }
}
