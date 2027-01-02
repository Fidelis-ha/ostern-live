/**
 * Data-Driven Scene Runtime (Bibel §4, §5, §6, §7)
 *
 * Loads and runs any scene package exclusively via `public/scenes/<sceneId>/scene.json`.
 * Zero hardcoded scene asset URLs, zero Math.random(), zero performance.now().
 * All animation, shader time, particles, LODs, and shadow-focus updates flow from `EngineClock`.
 */

import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { EngineClock, SeededRng } from './clock';
import type { EngineRenderer } from './renderer';
import { AssetLoader, type ProgressCallback } from './assetLoader';
import { disposeObject3D } from './dispose';
import { LightingSystem } from './lighting';
import { CharacterLodManager } from './lodManager';
import {
  applyLegacyGroundAo,
  applyStaticEnvLightmap,
  calibrateMaterialSurface,
  createJerusalemSwiftMaterial,
  createSoftParticleSprite,
  createSpringSkyDome,
  createWaterStreamMaterial,
  createWaterSurfaceMaterial,
  upgradeDynamicPropMaterial,
  type TimeDrivenMaterialHandle,
} from './materials';
import {
  QUALITY_PRESETS,
  type QualityPreset,
} from './quality';
import {
  resolveCharacterAssetUrl,
  resolveEnvironmentAssetUrl,
  resolveSceneAssetUrl,
  type QualityTier,
  type SceneManifest,
} from './sceneManifest';

export interface IndexedSceneNodes {
  envMeshes: THREE.Mesh[];
  propMeshes: THREE.Mesh[];
  navMeshes: THREE.Mesh[];
  colMeshes: THREE.Mesh[];
  pois: Map<string, THREE.Object3D>;
  cams: Map<string, THREE.Object3D>;
  audioNodes: Map<string, THREE.Object3D>;
  characters: Map<string, THREE.Object3D>;
  spawnPlayer: THREE.Object3D | null;
}

export class SceneRuntime {
  public readonly scene: THREE.Scene;
  public readonly lighting: LightingSystem;
  public readonly lodManager = new CharacterLodManager();
  public readonly assetLoader: AssetLoader;

  public manifest: SceneManifest | null = null;
  public environmentRoot: THREE.Object3D | null = null;
  public nodes: IndexedSceneNodes = this.createEmptyIndex();

  private skyDome: THREE.Mesh;
  private mixers: THREE.AnimationMixer[] = [];
  private environmentMixer: THREE.AnimationMixer | null = null;
  private characterClips = new Map<
    string,
    {
      mixer: THREE.AnimationMixer;
      clips: Map<string, THREE.AnimationClip>;
      activeAction: THREE.AnimationAction | null;
      activeClipName: string | null;
    }
  >();
  private standaloneCharacters: Array<{ id: string; root: THREE.Object3D }> = [];
  private waterHandles: TimeDrivenMaterialHandle[] = [];
  private waterDroplets: THREE.Points | null = null;
  private dropletOrigin = new THREE.Vector3(1.0674, 0.4629, 1.3501);
  private dustMotes: THREE.Points | null = null;
  private airMotes: THREE.Points | null = null;
  private aliyahSunMotes: THREE.Points | null = null;
  private tamidAltarSmoke: THREE.Points | null = null;
  private jerusalemSwifts: THREE.InstancedMesh | null = null;
  private swiftMatHandle: TimeDrivenMaterialHandle | null = null;
  private swiftOrbits: Array<{
    cx: number;
    cy: number;
    cz: number;
    rx: number;
    rz: number;
    speed: number;
    phase: number;
    scale: number;
  }> = [];
  private readonly swiftDummy = new THREE.Object3D();
  private clothMeshes: Array<{ mesh: THREE.Mesh; baseRotX: number; baseRotZ: number; ampScale: number }> = [];
  private foliageMeshes: Array<{ mesh: THREE.Object3D; baseRotZ: number }> = [];
  private currentTier: QualityTier = 'medium';
  private particleRng: SeededRng;

  private loadGeneration = 0;
  private disposed = false;
  private backgroundUpgradeDeferred = false;
  private backgroundUpgradeResolvers: Array<() => void> = [];
  private currentSceneId: string | null = null;
  private loadedEnvUrl: string | null = null;
  private groundAoTex: THREE.Texture | null = null;
  private activeLightmapTextures = new Set<THREE.Texture>();
  private groundLightmapEntries: Array<{
    mesh: THREE.Mesh;
    lightmapTex: THREE.Texture;
    lightmapIntensity: number;
    wetProbeMap: THREE.Texture | null;
    hasRealtimeShadow: boolean;
  }> = [];
  private onEnvironmentUpgraded?: (manifest: SceneManifest, tier: QualityTier) => void;

  constructor(
    private readonly engineRenderer: EngineRenderer,
    private readonly clock: EngineClock,
    rng: SeededRng,
  ) {
    this.scene = new THREE.Scene();
    this.particleRng = rng.fork('scene-particles');
    this.lighting = new LightingSystem(this.scene, engineRenderer);
    this.assetLoader = new AssetLoader(engineRenderer);

    this.skyDome = createSpringSkyDome(
      engineRenderer.supportsNodeMaterials(),
      this.lighting.sunDirection,
    );
    this.scene.add(this.skyDome);
  }

  public setOnEnvironmentUpgraded(
    cb: ((manifest: SceneManifest, tier: QualityTier) => void) | undefined,
  ): void {
    this.onEnvironmentUpgraded = cb;
  }

  public getLoadedEnvironmentUrl(): string | null {
    return this.loadedEnvUrl;
  }

  public async loadScene(
    sceneId: string,
    targetTier: QualityTier,
    onProgress?: ProgressCallback,
  ): Promise<SceneManifest> {
    this.assetLoader.initKtx2Support(this.engineRenderer);
    this.scene.remove(this.skyDome);
    this.skyDome.geometry.dispose();
    (this.skyDome.material as THREE.Material).dispose();
    this.skyDome = createSpringSkyDome(this.engineRenderer.supportsNodeMaterials());
    this.scene.add(this.skyDome);

    this.clearCurrentScene();
    const generation = this.loadGeneration;
    this.currentTier = targetTier;
    this.lodManager.setTier(targetTier);

    onProgress?.({
      phase: 'manifest',
      percent: 5,
      loadedBytes: 0,
      totalBytes: 0,
      message: 'Lade Szenen-Manifest…',
    });

    const manifest = await this.assetLoader.loadManifest(sceneId);
    if (this.disposed || generation !== this.loadGeneration) return manifest;

    this.manifest = manifest;
    this.currentSceneId = manifest.id;
    this.lighting.configureFromManifest(manifest);

    // Refresh sky dome so solar scattering aligns with this scene's exact sun direction
    this.scene.remove(this.skyDome);
    this.skyDome.geometry.dispose();
    (this.skyDome.material as THREE.Material).dispose();
    this.skyDome = createSpringSkyDome(
      this.engineRenderer.supportsNodeMaterials(),
      this.lighting.sunDirection,
    );
    this.scene.add(this.skyDome);

    // Parallel load: HDRI + Playable Base Environment GLB + Optional Ground AO / Lightmaps
    const groundAoPromise = manifest.environment.groundAo
      ? this.assetLoader
          .loadTexture(
            resolveSceneAssetUrl(manifest.id, manifest.environment.groundAo),
            true,
            manifest.id,
          )
          .catch(() => null)
      : Promise.resolve(null);

    const [envResult, groundAoTex] = await Promise.all([
      this.assetLoader.loadPlayableEnvironment(manifest, targetTier, onProgress),
      groundAoPromise,
      this.lighting.loadEnvironmentHdri(manifest),
    ]);
    if (this.disposed || generation !== this.loadGeneration) return manifest;

    this.loadedEnvUrl = envResult.loadedUrl;
    this.groundAoTex = groundAoTex;

    onProgress?.({
      phase: 'lightmaps',
      percent: 76,
      loadedBytes: 0,
      totalBytes: 0,
      message: 'Bereite Licht & Reflexionen vor…',
    });

    const lightmapBundle = await this.assetLoader.loadLightMapsForTier(
      manifest,
      envResult.loadedTier,
    );
    if (this.disposed || generation !== this.loadGeneration) return manifest;

    // Apply target tier shadow mode BEFORE mounting environment materials so TSL
    // static-ground ShadowNodes are only attached when shadowMap.enabled is true.
    const preset = QUALITY_PRESETS[targetTier];
    this.lighting.applyShadowQuality(preset.shadowMode, preset.shadowFrustumRadius);

    await this.mountEnvironment(
      manifest,
      envResult.gltf.scene,
      envResult.gltf.animations,
      groundAoTex,
      lightmapBundle,
      targetTier,
    );
    if (this.disposed || generation !== this.loadGeneration) return manifest;

    onProgress?.({
      phase: 'characters',
      percent: 88,
      loadedBytes: 0,
      totalBytes: 0,
      message: 'Platziere Figuren…',
    });

    await this.mountCharacters(manifest, envResult.loadedTier);
    if (this.disposed || generation !== this.loadGeneration) return manifest;

    // Finalize quality preset (LOD tier, shadows, blob visibility & anisotropy)
    this.applyQualityPreset(preset);

    // Progressive background upgrade when playable base was `low` and target is higher
    if (envResult.needsUpgrade) {
      void this.streamUpgradeInBackground(manifest, targetTier, onProgress, generation);
    }

    onProgress?.({
      phase: 'ready',
      percent: 100,
      loadedBytes: 0,
      totalBytes: 0,
      message: 'Bereit · 100 % lokal im Browser',
    });

    return manifest;
  }

  public applyQualityPreset(preset: QualityPreset): void {
    this.currentTier = preset.tier === 'ultra' ? 'high' : preset.tier;
    this.lodManager.setTier(preset.tier);
    this.lighting.applyShadowQuality(preset.shadowMode, preset.shadowFrustumRadius);

    const useNodes = this.engineRenderer.supportsNodeMaterials();
    const aniso = Math.min(preset.anisotropy, this.engineRenderer.getMaxAnisotropy());
    const wantRealtimeShadow = this.lighting.sunLight.castShadow;

    // Sync TSL ground shadow nodes whenever realtime shadows are toggled (e.g. Low <-> Medium/High)
    // so WebGPURenderer never updates a ShadowNode while shadowMap.enabled is false.
    if (useNodes && this.groundLightmapEntries.length > 0) {
      for (const entry of this.groundLightmapEntries) {
        if (entry.hasRealtimeShadow === wantRealtimeShadow) continue;
        const prevMat = entry.mesh.material;
        applyStaticEnvLightmap(
          entry.mesh,
          entry.lightmapTex,
          entry.lightmapIntensity,
          true,
          {
            sunDirection: this.lighting.sunDirection,
            sunLight: this.lighting.sunLight,
            wetProbeMap: entry.wetProbeMap,
            enableRealtimeShadow: wantRealtimeShadow,
          },
        );
        entry.hasRealtimeShadow = wantRealtimeShadow;
        if (prevMat && prevMat !== entry.mesh.material) {
          const toDispose = Array.isArray(prevMat) ? prevMat : [prevMat];
          const disposePrev = () => {
            for (const mat of toDispose) {
              try {
                mat.dispose();
              } catch {
                // Ignore already-released WebGPU node materials
              }
            }
          };
          if (typeof requestAnimationFrame !== 'undefined') {
            requestAnimationFrame(() => requestAnimationFrame(disposePrev));
          } else {
            disposePrev();
          }
        }
      }
    }

    // Update texture anisotropy on active scene materials
    if (this.environmentRoot) {
      this.environmentRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of mats) {
            calibrateMaterialSurface(mat, aniso);
          }
        }
      });
    }
  }

  /**
   * Advances all scene animations, TSL water uniforms, deterministic particles,
   * LOD transitions, and local 3–4 m sun shadow frustum focus.
   */
  public update(cameraWorldPos: THREE.Vector3, shadowFocusPos: THREE.Vector3): void {
    const dt = this.clock.delta();
    const t = this.clock.now();

    for (const mx of this.mixers) {
      mx.update(dt);
    }

    for (const handle of this.waterHandles) {
      handle.setTime(t);
    }

    // Deterministic pouring water droplets
    if (this.waterDroplets) {
      const posAttr = this.waterDroplets.geometry.getAttribute('position') as THREE.BufferAttribute;
      const orig = this.dropletOrigin;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) - dt * 0.78;
        if (y < orig.y - 0.2) {
          y = orig.y + 0.03;
          posAttr.setX(i, orig.x + Math.sin(t * 19 + i) * 0.018);
          posAttr.setZ(i, orig.z + Math.cos(t * 15 + i) * 0.018);
        }
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }

    // Subtle physical sawdust motes near carpenter bench
    if (this.dustMotes) {
      const dAttr = this.dustMotes.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < dAttr.count; i++) {
        let y = dAttr.getY(i) - dt * 0.055;
        if (y < 0.35) y = 1.9;
        dAttr.setY(i, y);
        dAttr.setX(i, dAttr.getX(i) + Math.sin(t * 0.85 + i * 1.3) * 0.0007);
      }
      dAttr.needsUpdate = true;
    }

    // Ultra-subtle sunlit courtyard air/pollen motes drifting lazily through April morning light
    if (this.airMotes) {
      const aAttr = this.airMotes.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < aAttr.count; i++) {
        let y = aAttr.getY(i) + Math.sin(t * 0.42 + i * 1.7) * dt * 0.035;
        if (y < 0.65) y = 3.2;
        if (y > 3.6) y = 0.8;
        aAttr.setY(i, y);
        aAttr.setX(i, aAttr.getX(i) + Math.cos(t * 0.31 + i * 0.9) * dt * 0.04);
      }
      aAttr.needsUpdate = true;
    }

    // Warm golden morning dust motes drifting lazily inside the 08:14 Aliyah East-window sunbeam
    if (this.aliyahSunMotes) {
      const sAttr = this.aliyahSunMotes.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < sAttr.count; i++) {
        let x = sAttr.getX(i) + Math.sin(t * 0.28 + i * 1.43) * dt * 0.022;
        let y = sAttr.getY(i) + Math.cos(t * 0.24 + i * 1.91) * dt * 0.018;
        let z = sAttr.getZ(i) + Math.sin(t * 0.21 + i * 0.87) * dt * 0.018;
        if (x < 0.05) x = 2.35;
        if (x > 2.40) x = 0.15;
        if (y < 3.12) y = 5.10;
        if (y > 5.20) y = 3.20;
        if (z < 8.10) z = 10.35;
        if (z > 10.45) z = 8.20;
        sAttr.setXYZ(i, x, y, z);
      }
      sAttr.needsUpdate = true;
    }

    // Slender rising white smoke column from the 08:14 morning Tamid sacrifice at the distant Temple altar
    if (this.tamidAltarSmoke) {
      const tAttr = this.tamidAltarSmoke.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < tAttr.count; i++) {
        let y = tAttr.getY(i) + dt * 0.42;
        if (y > 35.5) {
          y = 19.6 + (i / tAttr.count) * 1.2;
        }
        const hNorm = Math.max(0, (y - 19.6) / 15.9);
        const driftX = 3.8 - hNorm * 1.85 + Math.sin(t * 0.35 + i * 0.9) * (0.25 + hNorm * 0.65);
        const driftZ = -63.8 + Math.cos(t * 0.28 + i * 1.1) * (0.18 + hNorm * 0.45);
        tAttr.setXYZ(i, driftX, y, driftZ);
      }
      tAttr.needsUpdate = true;
    }

    // 8 wheeling April Common Swifts (Apus apus, Ps 84:4) with burst-flap / glide cadence & thermals!
    if (this.swiftMatHandle) {
      this.swiftMatHandle.setTime(t);
    }
    if (this.jerusalemSwifts && this.swiftOrbits.length > 0) {
      for (let i = 0; i < this.swiftOrbits.length; i++) {
        const o = this.swiftOrbits[i];
        const ang = t * o.speed + o.phase;
        // Slight elliptical weave + gentle soaring thermal altitude rise/fall
        const wob = Math.sin(ang * 2.0 + i * 1.4) * 1.15;
        const x = o.cx + Math.cos(ang) * (o.rx + wob * 0.45);
        const z = o.cz + Math.sin(ang) * (o.rz - wob * 0.35);
        const y = o.cy + Math.sin(ang * 1.5 + i * 0.9) * 1.15 + Math.cos(t * 0.55 + i) * 0.45;
        const dx = -Math.sin(ang) * o.rx * o.speed;
        const dz = Math.cos(ang) * o.rz * o.speed;
        const dy = Math.cos(ang * 1.5 + i * 0.9) * 1.15 * 1.5 * o.speed;
        const yaw = Math.atan2(dx, dz);
        const turnSign = o.speed >= 0 ? 1 : -1;
        const bank = turnSign * (0.42 + Math.sin(ang * 2.0 + i) * 0.16);
        const pitch = -Math.atan2(dy, Math.hypot(dx, dz)) * 0.85;
        this.swiftDummy.position.set(x, y, z);
        this.swiftDummy.rotation.set(pitch, yaw, bank, 'YXZ');
        this.swiftDummy.scale.setScalar(o.scale);
        this.swiftDummy.updateMatrix();
        this.jerusalemSwifts.setMatrixAt(i, this.swiftDummy.matrix);
      }
      this.jerusalemSwifts.instanceMatrix.needsUpdate = true;
    }

    // Gently swaying laundry cloths & indoor hanging curtains/textiles in the April morning draft
    for (let idx = 0; idx < this.clothMeshes.length; idx++) {
      const entry = this.clothMeshes[idx];
      const a = entry.ampScale;
      const phase = t * (1.15 + (idx % 3) * 0.14) + idx * 1.07;
      entry.mesh.rotation.x = entry.baseRotX + (Math.sin(phase) * 0.032 + Math.sin(phase * 2.13) * 0.009) * a;
      entry.mesh.rotation.z = entry.baseRotZ + Math.cos(phase * 0.72) * 0.011 * a;
    }

    // Soft April morning breeze across olive/fig/pomegranate foliage
    for (let idx = 0; idx < this.foliageMeshes.length; idx++) {
      const f = this.foliageMeshes[idx];
      f.mesh.rotation.z = f.baseRotZ + Math.sin(t * 0.92 + idx * 1.6) * 0.0045;
    }

    // Distance-based LOD evaluation for all 10 characters
    this.lodManager.update(cameraWorldPos);

    // Local 3–4 m real-time sun shadow frustum tracking
    this.lighting.updateShadowFocus(shadowFocusPos);
  }

  /**
   * Crossfades a character's AnimationMixer to a named clip (from `# anim:<Clip>` or FSM)
   * when that clip exists on the character rig.
   */
  public playCharacterClip(characterId: string, clipName: string | null, fadeSec = 0.25): void {
    if (!clipName) return;
    const entry = this.characterClips.get(characterId);
    if (!entry || entry.activeClipName === clipName) return;
    const nextClip = entry.clips.get(clipName);
    if (!nextClip) return;

    const nextAction = entry.mixer.clipAction(nextClip);
    nextAction.reset().fadeIn(fadeSec).play();
    if (entry.activeAction && entry.activeAction !== nextAction) {
      entry.activeAction.fadeOut(fadeSec);
    }
    entry.activeAction = nextAction;
    entry.activeClipName = clipName;
  }

  public getPlayerSpawnTransform(): {
    position: THREE.Vector3;
    yaw: number;
    eyeHeight: number;
    floorY: number;
  } {
    const eyeHeight = this.manifest?.player.eyeHeight ?? 1.62;
    if (this.nodes.spawnPlayer) {
      const wp = new THREE.Vector3();
      const wq = new THREE.Quaternion();
      this.nodes.spawnPlayer.getWorldPosition(wp);
      this.nodes.spawnPlayer.getWorldQuaternion(wq);
      const euler = new THREE.Euler().setFromQuaternion(wq, 'YXZ');
      const floorY = Math.abs(wp.y) > 0.05 ? wp.y : 0;
      return {
        position: new THREE.Vector3(wp.x, floorY + eyeHeight, wp.z),
        yaw: euler.y,
        eyeHeight,
        floorY,
      };
    }
    // Default courtyard entry looking north toward water trough & well
    return {
      position: new THREE.Vector3(-0.15, eyeHeight, 6.45),
      yaw: 0.04,
      eyeHeight,
      floorY: 0,
    };
  }

  public dispose(): void {
    this.disposed = true;
    this.clearCurrentScene();
    this.lighting.dispose();
    this.assetLoader.dispose();
    this.scene.remove(this.skyDome);
    this.skyDome.geometry.dispose();
    (this.skyDome.material as THREE.Material).dispose();
  }

  private async mountEnvironment(
    manifest: SceneManifest,
    root: THREE.Object3D,
    animations: THREE.AnimationClip[],
    groundAoTex: THREE.Texture | null,
    lightmapBundle: {
      metadata: {
        lightmapScale?: number;
        waterRippleCenter?: [number, number, number];
        atlases?: Record<string, string[]>;
      } | null;
      textures: Map<string, THREE.Texture>;
    },
    tier: QualityTier,
  ): Promise<void> {
    this.environmentRoot = root;
    this.groundLightmapEntries = [];
    this.scene.add(root);

    for (const tex of lightmapBundle.textures.values()) {
      this.activeLightmapTextures.add(tex);
    }

    const useNodes = this.engineRenderer.supportsNodeMaterials();
    const aniso = Math.min(
      QUALITY_PRESETS[tier].anisotropy,
      this.engineRenderer.getMaxAnisotropy(),
    );

    if (groundAoTex) {
      groundAoTex.wrapS = THREE.ClampToEdgeWrapping;
      groundAoTex.wrapT = THREE.ClampToEdgeWrapping;
    }

    // Load / capture local Reflection Probes BEFORE binding static wet stone & water TSL materials
    await this.lighting.buildWaterReflectionProbes(manifest, root);
    const troughProbe = this.lighting.getReflectionProbe('WaterTrough');
    const wellProbe = this.lighting.getReflectionProbe('CourtyardWell');

    // Build reverse lookup meshName -> lightmap atlas texture
    const meshToLightmap = new Map<string, THREE.Texture>();
    if (lightmapBundle.metadata?.atlases) {
      for (const [atlasName, meshNames] of Object.entries(lightmapBundle.metadata.atlases)) {
        const tex = lightmapBundle.textures.get(atlasName);
        if (!tex) continue;
        for (const mn of meshNames) {
          meshToLightmap.set(mn, tex);
        }
      }
    }
    const lmIntensity =
      (manifest.environment.lightmapIntensity ?? 1.0) *
      (lightmapBundle.metadata?.lightmapScale ?? 1.0);

    const rc = lightmapBundle.metadata?.waterRippleCenter;
    const rippleCenterWorld = rc ? new THREE.Vector3(rc[0], rc[1], rc[2]) : null;
    if (rippleCenterWorld) {
      this.dropletOrigin.copy(rippleCenterWorld);
      this.dropletOrigin.y += 0.16;
    }

    // Prepare TSL water materials with real baked reflection probes attached immediately
    const troughWater = createWaterSurfaceMaterial({
      isTrough: true,
      kind: 'trough',
      sunDirection: this.lighting.sunDirection,
      reflectionProbeMap: troughProbe,
      rippleCenterWorld,
      useNodeMaterials: useNodes,
    });
    const wellWater = createWaterSurfaceMaterial({
      isTrough: false,
      kind: 'well',
      sunDirection: this.lighting.sunDirection,
      reflectionProbeMap: wellProbe,
      useNodeMaterials: useNodes,
    });
    const mikvehWater = createWaterSurfaceMaterial({
      isTrough: false,
      kind: 'mikveh',
      sunDirection: this.lighting.sunDirection,
      reflectionProbeMap: wellProbe,
      useNodeMaterials: useNodes,
    });
    const streamWater = createWaterStreamMaterial({
      sunDirection: this.lighting.sunDirection,
      reflectionProbeMap: troughProbe,
      isSplash: false,
      useNodeMaterials: useNodes,
    });
    const splashWater = createWaterStreamMaterial({
      sunDirection: this.lighting.sunDirection,
      reflectionProbeMap: troughProbe,
      isSplash: true,
      useNodeMaterials: useNodes,
    });
    this.waterHandles.push(troughWater, wellWater, mikvehWater, streamWater, splashWater);

    // Index all Bibel §5 prefixes & apply materials/lightmaps
    root.traverse((obj) => {
      const name = obj.name || '';
      if (name === manifest.player.spawn || name === 'SPAWN_Player') {
        this.nodes.spawnPlayer = obj;
      } else if (name.startsWith('POI_')) {
        this.nodes.pois.set(name, obj);
      } else if (name.startsWith('CAM_')) {
        this.nodes.cams.set(name, obj);
      } else if (name.startsWith('AUDIO_')) {
        this.nodes.audioNodes.set(name, obj);
      } else if (name.startsWith('NPC_') || name.startsWith('ANIMAL_')) {
        let ancestor = obj.parent;
        let hasCharacterAncestor = false;
        while (ancestor && ancestor !== root) {
          if (ancestor.name.startsWith('NPC_') || ancestor.name.startsWith('ANIMAL_')) {
            hasCharacterAncestor = true;
            break;
          }
          ancestor = ancestor.parent;
        }
        if (!hasCharacterAncestor) {
          this.nodes.characters.set(name, obj);
        }
      }

      if (name.includes('CourtyardFoliage') && !(obj as THREE.Mesh).isMesh) {
        this.foliageMeshes.push({ mesh: obj, baseRotZ: obj.rotation.z });
      }

      if (!(obj as THREE.Mesh).isMesh) return;
      const m = obj as THREE.Mesh;

      if (name.startsWith('COL_')) {
        m.visible = false;
        this.nodes.colMeshes.push(m);
        return;
      }
      if (name.startsWith('NAV_')) {
        m.visible = false;
        this.nodes.navMeshes.push(m);
        return;
      }

      if (name.startsWith('ENV_')) {
        this.nodes.envMeshes.push(m);
      } else if (name.startsWith('PROP_')) {
        this.nodes.propMeshes.push(m);
      }

      // Water surfaces, stream & splash crown
      if (name.includes('WaterTrough_Surface') || name.includes('Water_Trough')) {
        m.castShadow = false;
        m.receiveShadow = false;
        m.material = troughWater.material;
        return;
      }
      if (name.includes('CourtyardWell_Water') || name.includes('Water_Well')) {
        m.castShadow = false;
        m.receiveShadow = false;
        m.material = wellWater.material;
        return;
      }
      if (name.includes('Mikveh_Water')) {
        m.castShadow = false;
        m.receiveShadow = false;
        m.material = mikvehWater.material;
        return;
      }
      if (name.includes('SpilledWaterStream') || name.includes('Water_Stream')) {
        m.castShadow = false;
        m.receiveShadow = false;
        m.material = streamWater.material;
        return;
      }
      if (name.includes('WaterSplash')) {
        m.castShadow = false;
        m.receiveShadow = false;
        m.material = splashWater.material;
        return;
      }

      // Static ENV_* with baked Cycles HDR lightmap on UV1 (real-time lights disabled via lights([]))
      const cleanName = name.replace(/\.\d+$/, '');
      const lmTex = meshToLightmap.get(name) ?? meshToLightmap.get(cleanName);
      if (lmTex) {
        const enableRealtimeShadow = this.lighting.sunLight.castShadow;
        const origMat = Array.isArray(m.material) ? m.material[0] : m.material;
        const origMatName = origMat?.name || '';
        const isEarth =
          origMatName.includes('Earth') ||
          origMatName.includes('Paving') ||
          name.includes('Ground');

        applyStaticEnvLightmap(m, lmTex, lmIntensity, useNodes, {
          sunDirection: this.lighting.sunDirection,
          sunLight: this.lighting.sunLight,
          wetProbeMap: troughProbe,
          enableRealtimeShadow,
        });
        if (useNodes && isEarth) {
          this.groundLightmapEntries.push({
            mesh: m,
            lightmapTex: lmTex,
            lightmapIntensity: lmIntensity,
            wetProbeMap: troughProbe,
            hasRealtimeShadow: enableRealtimeShadow,
          });
        }
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          calibrateMaterialSurface(mat, aniso);
        }
        return;
      }

      // Legacy CourtyardGround baked AO
      if (name === 'CourtyardGround' && groundAoTex) {
        applyLegacyGroundAo(m, groundAoTex, useNodes);
        return;
      }

      // Dynamic PROP_* & ANIMAL_* upgraded to TSL with object AO, cloth sheen & backlit foliage
      // Only large ground animals (Goat, Donkey) & major props cast real-time shadows;
      // tiny perched sparrows/doves/lizard stay inside draw-call budget (<= 150).
      const shouldCastShadow =
        !name.startsWith('ENV_Ground') &&
        name !== 'CourtyardGround' &&
        (name.includes('Tabun') ||
          name.includes('Workbench') ||
          name.includes('Quern') ||
          name.includes('ANIMAL_Goat') ||
          name.includes('ANIMAL_Donkey') ||
          name.includes('WellBucket'));
      m.castShadow = shouldCastShadow;
      m.receiveShadow = true;

      if (Array.isArray(m.material)) {
        m.material = m.material.map((mat) =>
          upgradeDynamicPropMaterial(m, mat, this.lighting.sunDirection, aniso, useNodes),
        );
      } else {
        m.material = upgradeDynamicPropMaterial(
          m,
          m.material,
          this.lighting.sunDirection,
          aniso,
          useNodes,
        );
      }

      if (name.includes('Clothesline') && name.includes('Cloth')) {
        this.clothMeshes.push({
          mesh: m,
          baseRotX: m.rotation.x,
          baseRotZ: m.rotation.z,
          ampScale: 1.0,
        });
      } else if (
        name.startsWith('PROP_Aliyah_Curtain') ||
        name.startsWith('PROP_Aliyah_HungCloak') ||
        name.startsWith('PROP_Aliyah_HangingBasket') ||
        name.startsWith('PROP_Aliyah_HerbBraid')
      ) {
        this.clothMeshes.push({
          mesh: m,
          baseRotX: m.rotation.x,
          baseRotZ: m.rotation.z,
          ampScale: name.includes('Curtain') ? 0.68 : 0.42,
        });
      }
      // Note: Doves, sparrows & Hardun lizard now have dedicated independent skeletal rigs inside env GLB!
      if (name.includes('CourtyardFoliage')) {
        this.foliageMeshes.push({ mesh: m, baseRotZ: m.rotation.z });
      }
    });

    // Start embedded animations driven strictly by EngineClock
    if (animations && animations.length > 0) {
      const mixer = new THREE.AnimationMixer(root);
      for (const clip of animations) {
        mixer.clipAction(clip).play();
      }
      this.environmentMixer = mixer;
      this.mixers.push(mixer);
    }

    // Courtyard & Aliyah micro-life (deterministic SeededRng, real physical particles — ZERO fog/god rays!)
    this.createSawdustMotes();
    this.createMorningAirMotes();
    this.createAliyahSunbeamMotes();
    this.createTamidAltarSmoke();
    this.createJerusalemSwifts();
    const streamObj =
      root.getObjectByName('PROP_Water_Stream') ?? root.getObjectByName('SpilledWaterStream');
    if (!rippleCenterWorld && streamObj) {
      streamObj.getWorldPosition(this.dropletOrigin);
    }
    this.createWaterSplashParticles(this.dropletOrigin);
  }

  private async mountCharacters(
    manifest: SceneManifest,
    loadedEnvTier: QualityTier,
  ): Promise<void> {
    const envUrl = resolveEnvironmentAssetUrl(manifest, loadedEnvTier);
    const wp = new THREE.Vector3();
    const aniso = Math.min(
      QUALITY_PRESETS[loadedEnvTier].anisotropy,
      this.engineRenderer.getMaxAnisotropy(),
    );

    // Load optional shared master-skeleton animation library once (DEC-019)
    let sharedAnimations: THREE.AnimationClip[] = [];
    let sharedSkeletonRoot: THREE.Object3D | null = null;
    if (manifest.sharedAnimations) {
      try {
        const animUrl = resolveSceneAssetUrl(manifest.id, manifest.sharedAnimations);
        const animGltf = await this.assetLoader.loadGltf(animUrl, undefined, manifest.id);
        sharedAnimations = animGltf.animations ?? [];
        sharedSkeletonRoot = animGltf.scene ?? null;
      } catch (err) {
        console.warn('[SceneRuntime] Optional sharedAnimations load skipped:', err);
      }
    }

    for (const ch of manifest.characters) {
      const charUrl = resolveCharacterAssetUrl(manifest, ch, loadedEnvTier);
      let node = this.nodes.characters.get(ch.id) ?? this.environmentRoot?.getObjectByName(ch.id) ?? null;

      // Load standalone character GLB (or extract a named character from a shared GLB)
      if (!node && charUrl !== envUrl) {
        try {
          const gltf = await this.assetLoader.loadGltf(charUrl, undefined, manifest.id);
          node = extractCharacterSubtree(gltf.scene, ch.id);

          node.traverse((child) => {
            if (!(child as THREE.Mesh).isMesh) return;
            const m = child as THREE.Mesh;
            m.castShadow = true;
            m.receiveShadow = true;
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            for (const mat of mats) {
              calibrateMaterialSurface(mat, aniso);
            }
          });

          const spawnPoi =
            this.nodes.pois.get(ch.spawn) ??
            this.environmentRoot?.getObjectByName(ch.spawn);
          if (spawnPoi) {
            spawnPoi.getWorldPosition(wp);
            node.position.copy(wp);
            node.quaternion.copy(spawnPoi.quaternion);
          }
          this.scene.add(node);
          this.nodes.characters.set(ch.id, node);
          this.standaloneCharacters.push({ id: ch.id, root: node });

          const matchedClips = selectCharacterClips(node, gltf.animations, ch.defaultClip);
          const sharedMatched =
            !ch.id.startsWith('ANIMAL_') && sharedAnimations.length > 0
              ? selectCharacterClips(node, sharedAnimations)
              : [];

          if (matchedClips.length > 0 || sharedMatched.length > 0) {
            const mixer = new THREE.AnimationMixer(node);
            const clipMap = new Map<string, THREE.AnimationClip>();
            for (const c of matchedClips) {
              clipMap.set(c.name, c);
            }
            // Shared 56-bone master clips override embedded placeholder clips of the same name,
            // retargeted onto each character's own rest bone translations & bind quaternions
            for (const sc of sharedMatched) {
              const retargeted = retargetSharedClipForCharacter(sc, sharedSkeletonRoot, node);
              clipMap.set(retargeted.name, retargeted);
            }
            const defaultClip =
              clipMap.get(ch.defaultClip) ?? matchedClips[0] ?? sharedMatched[0];
            const activeAction = mixer.clipAction(defaultClip);
            activeAction.play();
            this.mixers.push(mixer);
            this.characterClips.set(ch.id, {
              mixer,
              clips: clipMap,
              activeAction,
              activeClipName: defaultClip.name,
            });
          }
        } catch (err) {
          console.warn(`[SceneRuntime] Optional character ${ch.id} skipped:`, err);
        }
      }

      if (node) {
        node.getWorldPosition(wp);
        this.lodManager.register({
          id: ch.id,
          role: ch.role,
          position: { x: wp.x, y: wp.y, z: wp.z },
          root: node,
        });
        this.lighting.registerBlobShadow(ch.id, wp);
      } else {
        // Still register character manifest entry in LOD manager so all 10 roles are tracked
        this.lodManager.register({
          id: ch.id,
          role: ch.role,
          position: { x: 0, y: 0, z: 0 },
        });
      }
    }
  }

  /**
   * Pauses/resumes background tier swaps (e.g. during the live 22 s Demo-Clip or Story Recording)
   * so heavy GLB/KTX2 decoding and NavMesh rebuilds never cause mid-demo frame freezes.
   */
  public setBackgroundUpgradeDeferred(deferred: boolean): void {
    this.backgroundUpgradeDeferred = deferred;
    if (!deferred && this.backgroundUpgradeResolvers.length > 0) {
      const pending = this.backgroundUpgradeResolvers.splice(0);
      for (const resolve of pending) resolve();
    }
  }

  private waitUntilBackgroundUpgradeAllowed(): Promise<void> {
    if (!this.backgroundUpgradeDeferred || this.disposed) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.backgroundUpgradeResolvers.push(resolve);
    });
  }

  /**
   * Streams higher-tier environment GLB and/or UV1 lightmaps in the background
   * when the scene initially booted on the playable `low` tier (Review H2).
   * Guarded by `loadGeneration` so stale upgrades from an earlier scene are discarded cleanly.
   */
  public async streamUpgradeInBackground(
    manifest: SceneManifest,
    targetTier: QualityTier,
    onProgress?: ProgressCallback,
    generation = this.loadGeneration,
  ): Promise<boolean> {
    await this.waitUntilBackgroundUpgradeAllowed();
    if (this.disposed || generation !== this.loadGeneration) return false;

    const targetEnvUrl = resolveEnvironmentAssetUrl(manifest, targetTier);
    const shouldSwapGlb = Boolean(targetEnvUrl && targetEnvUrl !== this.loadedEnvUrl);

    try {
      onProgress?.({
        phase: 'streaming',
        percent: 100,
        loadedBytes: 0,
        totalBytes: 0,
        message: `Lade ${targetTier.toUpperCase()}-Details nach…`,
      });

      const [highLm, targetGltf] = await Promise.all([
        this.assetLoader.loadLightMapsForTier(manifest, targetTier),
        shouldSwapGlb
          ? this.assetLoader.loadGltf(targetEnvUrl, undefined, manifest.id)
          : Promise.resolve(null),
      ]);

      await this.waitUntilBackgroundUpgradeAllowed();
      if (this.disposed || generation !== this.loadGeneration) {
        if (targetGltf) {
          const skipTextures = this.buildProtectedTextureSet();
          disposeObject3D(targetGltf.scene, skipTextures);
          this.assetLoader.evictGltfUrl(targetEnvUrl);
        }
        return false;
      }

      if (targetGltf) {
        const oldEnvRoot = this.environmentRoot;
        const oldEnvUrl = this.loadedEnvUrl;
        const oldWaterHandles = this.waterHandles;
        const oldDroplets = this.waterDroplets;
        const oldDust = this.dustMotes;
        const oldAir = this.airMotes;
        const oldAliyahMotes = this.aliyahSunMotes;
        const oldTamidSmoke = this.tamidAltarSmoke;
        const oldSwifts = this.jerusalemSwifts;
        const oldEnvMixer = this.environmentMixer;
        const oldLightMaps = new Set(this.activeLightmapTextures);

        // Detach old environment mixer without disturbing standalone character mixers
        if (oldEnvMixer) {
          oldEnvMixer.stopAllAction();
          oldEnvMixer.uncacheRoot(oldEnvMixer.getRoot());
          const idx = this.mixers.indexOf(oldEnvMixer);
          if (idx >= 0) this.mixers.splice(idx, 1);
          this.environmentMixer = null;
        }

        if (oldEnvRoot) this.scene.remove(oldEnvRoot);
        if (oldDroplets) this.scene.remove(oldDroplets);
        if (oldDust) this.scene.remove(oldDust);
        if (oldAir) this.scene.remove(oldAir);
        if (oldAliyahMotes) this.scene.remove(oldAliyahMotes);
        if (oldTamidSmoke) this.scene.remove(oldTamidSmoke);
        if (oldSwifts) this.scene.remove(oldSwifts);

        this.waterHandles = [];
        this.waterDroplets = null;
        this.dustMotes = null;
        this.airMotes = null;
        this.aliyahSunMotes = null;
        this.tamidAltarSmoke = null;
        this.jerusalemSwifts = null;
        this.swiftOrbits = [];
        this.clothMeshes = [];
        this.foliageMeshes = [];
        this.activeLightmapTextures = new Set();
        this.nodes = this.createEmptyIndex();

        await this.mountEnvironment(
          manifest,
          targetGltf.scene,
          targetGltf.animations,
          this.groundAoTex,
          highLm,
          targetTier,
        );

        // Re-check generation after async probe capture inside mountEnvironment
        if (this.disposed || generation !== this.loadGeneration) {
          return false;
        }

        // Re-link preserved standalone characters into the refreshed node index
        for (const sc of this.standaloneCharacters) {
          this.nodes.characters.set(sc.id, sc.root);
        }

        // Refresh LOD registrations for embedded & standalone characters
        this.lodManager.clear();
        const wp = new THREE.Vector3();
        for (const ch of manifest.characters) {
          const node =
            this.nodes.characters.get(ch.id) ??
            this.environmentRoot?.getObjectByName(ch.id) ??
            null;
          if (node) {
            node.getWorldPosition(wp);
            this.lodManager.register({
              id: ch.id,
              role: ch.role,
              position: { x: wp.x, y: wp.y, z: wp.z },
              root: node,
            });
            this.lighting.registerBlobShadow(ch.id, wp);
          } else {
            this.lodManager.register({
              id: ch.id,
              role: ch.role,
              position: { x: 0, y: 0, z: 0 },
            });
          }
        }

        this.loadedEnvUrl = targetEnvUrl;
        this.applyQualityPreset(QUALITY_PRESETS[this.currentTier]);

        // Dispose replaced environment resources safely without touching shared/active textures
        const skipTextures = this.buildProtectedTextureSet();
        if (this.groundAoTex) skipTextures.add(this.groundAoTex);
        for (const tex of this.activeLightmapTextures) {
          skipTextures.add(tex);
        }

        for (const handle of oldWaterHandles) {
          handle.dispose();
        }
        this.disposePoints(oldDroplets);
        this.disposePoints(oldDust);
        this.disposePoints(oldAir);
        this.disposePoints(oldAliyahMotes);
        this.disposePoints(oldTamidSmoke);
        if (oldSwifts) {
          oldSwifts.geometry.dispose();
          this.swiftMatHandle?.dispose();
          this.swiftMatHandle = null;
        }
        const disposeOldEnv = () => {
          if (oldEnvRoot) {
            try {
              disposeObject3D(oldEnvRoot, skipTextures);
            } catch {
              // WebGPU backend may have already released attribute buffers during swap
            }
          }
          for (const lmTex of oldLightMaps) {
            if (!skipTextures.has(lmTex)) {
              lmTex.dispose();
            }
          }
        };
        if (this.engineRenderer.supportsNodeMaterials() && typeof requestAnimationFrame !== 'undefined') {
          // Defer buffer release past the active WebGPU frame so render-pass bindings clear cleanly
          requestAnimationFrame(() => requestAnimationFrame(disposeOldEnv));
        } else {
          disposeOldEnv();
        }
        if (oldEnvUrl && oldEnvUrl !== targetEnvUrl) {
          this.assetLoader.evictGltfUrl(oldEnvUrl);
        }

        this.onEnvironmentUpgraded?.(manifest, targetTier);
        return true;
      }

      // Lightmaps-only upgrade on an identical environment GLB
      if (this.environmentRoot && highLm.metadata?.atlases && highLm.textures.size > 0) {
        const oldLightMaps = new Set(this.activeLightmapTextures);
        const nextLightMaps = new Set<THREE.Texture>();
        const useNodes = this.engineRenderer.supportsNodeMaterials();
        const lmIntensity =
          (manifest.environment.lightmapIntensity ?? 1.0) *
          (highLm.metadata.lightmapScale ?? 1.0);
        const troughProbe = this.lighting.getReflectionProbe('WaterTrough');
        const enableRealtimeShadow = this.lighting.sunLight.castShadow;
        this.groundLightmapEntries = [];
        for (const [atlasName, meshNames] of Object.entries(highLm.metadata.atlases)) {
          const tex = highLm.textures.get(atlasName);
          if (!tex) continue;
          nextLightMaps.add(tex);
          for (const mn of meshNames) {
            const obj = this.environmentRoot.getObjectByName(mn);
            if (obj && (obj as THREE.Mesh).isMesh) {
              const meshObj = obj as THREE.Mesh;
              const prevMat = meshObj.material;
              const matRef = Array.isArray(prevMat) ? prevMat[0] : prevMat;
              const matName =
                (matRef?.userData?.__staticEnvSrc as { name?: string } | undefined)?.name ??
                matRef?.name ??
                '';
              const isEarth =
                matName.includes('Earth') ||
                matName.includes('Paving') ||
                meshObj.name.includes('Ground');

              applyStaticEnvLightmap(meshObj, tex, lmIntensity, useNodes, {
                sunDirection: this.lighting.sunDirection,
                sunLight: this.lighting.sunLight,
                wetProbeMap: troughProbe,
                enableRealtimeShadow,
              });
              if (useNodes && isEarth) {
                this.groundLightmapEntries.push({
                  mesh: meshObj,
                  lightmapTex: tex,
                  lightmapIntensity: lmIntensity,
                  wetProbeMap: troughProbe,
                  hasRealtimeShadow: enableRealtimeShadow,
                });
              }
            }
          }
        }
        this.activeLightmapTextures = nextLightMaps;
        const skipTextures = this.buildProtectedTextureSet();
        for (const tex of nextLightMaps) skipTextures.add(tex);
        for (const oldTex of oldLightMaps) {
          if (!skipTextures.has(oldTex)) {
            oldTex.dispose();
          }
        }
        return true;
      }

      return false;
    } catch (err) {
      console.warn('[SceneRuntime] Background tier upgrade skipped:', err);
      return false;
    }
  }

  private createSawdustMotes(): void {
    const count = 42;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Positioned directly above the M2-Hist Tekton workbench under the East pergola
      positions[i * 3 + 0] = 3.25 + (this.particleRng.next() - 0.5) * 1.9;
      positions[i * 3 + 1] = 0.65 + this.particleRng.next() * 1.3;
      positions[i * 3 + 2] = -6.15 + (this.particleRng.next() - 0.5) * 2.2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xe6d4b5,
      size: 0.022,
      map: createSoftParticleSprite(),
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    this.dustMotes = new THREE.Points(geo, mat);
    this.dustMotes.name = 'FX_SawdustMotes';
    this.scene.add(this.dustMotes);
  }

  private createMorningAirMotes(): void {
    const count = 48;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = (this.particleRng.next() - 0.5) * 7.0;
      positions[i * 3 + 1] = 0.9 + this.particleRng.next() * 2.6;
      positions[i * 3 + 2] = -5.0 + this.particleRng.next() * 10.0;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xf7efe0,
      size: 0.018,
      map: createSoftParticleSprite(),
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    this.airMotes = new THREE.Points(geo, mat);
    this.airMotes.name = 'FX_MorningAirMotes';
    this.scene.add(this.airMotes);
  }

  private createAliyahSunbeamMotes(): void {
    // 64 ultra-subtle warm dust specks drifting across the 08:14 East-window sunbeam inside the Aliyah
    const count = 64;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s = this.particleRng.next();
      const spreadX = (this.particleRng.next() - 0.5) * 0.55;
      const spreadY = (this.particleRng.next() - 0.5) * 0.72;
      const spreadZ = (this.particleRng.next() - 0.5) * 1.55;
      positions[i * 3 + 0] = 2.28 - s * 1.95 + spreadX;
      positions[i * 3 + 1] = 4.95 - s * 1.65 + spreadY;
      positions[i * 3 + 2] = 9.45 - s * 0.65 + spreadZ;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xfff3d8,
      size: 0.014,
      map: createSoftParticleSprite(),
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.aliyahSunMotes = new THREE.Points(geo, mat);
    this.aliyahSunMotes.name = 'FX_AliyahSunbeamMotes';
    this.scene.add(this.aliyahSunMotes);
  }

  private createTamidAltarSmoke(): void {
    // Subtle slender column of rising white morning Tamid burnt-offering smoke over the distant Herodian Temple Mount
    const count = 28;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const hNorm = i / count;
      positions[i * 3 + 0] = 3.8 - hNorm * 1.8 + (this.particleRng.next() - 0.5) * 0.55;
      positions[i * 3 + 1] = 19.6 + hNorm * 15.6;
      positions[i * 3 + 2] = -63.8 + (this.particleRng.next() - 0.5) * 0.45;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xf4efe6,
      size: 1.85,
      map: createSoftParticleSprite(),
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    this.tamidAltarSmoke = new THREE.Points(geo, mat);
    this.tamidAltarSmoke.name = 'FX_TamidAltarSmoke';
    this.scene.add(this.tamidAltarSmoke);
  }

  private createJerusalemSwifts(): void {
    // Single InstancedMesh (1 draw call!) of 8 contoured 3D crescent-winged Common Swifts (Apus apus)
    // with vertex-colored sooty-brown plumage, pale throat, and TSL burst-flap / soaring-glide wing animation!
    const verts: number[] = [];
    const cols: number[] = [];
    const pushTri = (
      a: [number, number, number],
      b: [number, number, number],
      c: [number, number, number],
      ca: [number, number, number],
      cb: [number, number, number],
      cc: [number, number, number],
    ) => {
      verts.push(...a, ...b, ...c);
      cols.push(...ca, ...cb, ...cc);
    };
    const dark: [number, number, number] = [0.16, 0.14, 0.12];
    const mid: [number, number, number] = [0.22, 0.19, 0.16];
    const throat: [number, number, number] = [0.56, 0.53, 0.48];
    const tip: [number, number, number] = [0.11, 0.10, 0.09];

    // Contoured fuselage (dorsal ridge + keel + pale chin/throat)
    const nose: [number, number, number] = [0, 0.005, 0.15];
    const brow: [number, number, number] = [0, 0.028, 0.075];
    const throatPt: [number, number, number] = [0, -0.020, 0.075];
    const shL: [number, number, number] = [-0.028, 0.006, 0.045];
    const shR: [number, number, number] = [0.028, 0.006, 0.045];
    const backMid: [number, number, number] = [0, 0.022, -0.03];
    const bellyMid: [number, number, number] = [0, -0.018, -0.03];
    const rump: [number, number, number] = [0, 0.004, -0.095];

    pushTri(nose, brow, shL, throat, dark, mid);
    pushTri(nose, shR, brow, throat, mid, dark);
    pushTri(nose, shL, throatPt, throat, mid, throat);
    pushTri(nose, throatPt, shR, throat, throat, mid);
    pushTri(brow, backMid, shL, dark, dark, mid);
    pushTri(brow, shR, backMid, dark, mid, dark);
    pushTri(throatPt, shL, bellyMid, throat, mid, mid);
    pushTri(throatPt, bellyMid, shR, throat, mid, mid);
    pushTri(backMid, rump, shL, dark, mid, mid);
    pushTri(backMid, shR, rump, dark, mid, mid);
    pushTri(bellyMid, shL, rump, mid, mid, mid);
    pushTri(bellyMid, rump, shR, mid, mid, mid);

    // Swept multi-segment crescent wings (left & right mirror for natural flex in TSL)
    for (const s of [-1, 1]) {
      const r0: [number, number, number] = [s * 0.022, 0.010, 0.068];
      const r1: [number, number, number] = [s * 0.020, 0.006, -0.045];
      const m0: [number, number, number] = [s * 0.145, 0.020, 0.032];
      const m1: [number, number, number] = [s * 0.135, 0.010, -0.052];
      const o0: [number, number, number] = [s * 0.255, 0.012, -0.030];
      const o1: [number, number, number] = [s * 0.225, 0.002, -0.088];
      const tTip: [number, number, number] = [s * 0.360, -0.012, -0.155];
      pushTri(r0, m0, r1, mid, mid, dark);
      pushTri(r1, m0, m1, dark, mid, dark);
      pushTri(m0, o0, m1, mid, dark, dark);
      pushTri(m1, o0, o1, dark, dark, tip);
      pushTri(o0, tTip, o1, dark, tip, tip);
    }

    // Distinct deeply forked swift tail
    const tailBase: [number, number, number] = [0, 0.003, -0.085];
    const forkMid: [number, number, number] = [0, 0.001, -0.135];
    pushTri(tailBase, [-0.048, -0.002, -0.195], forkMid, mid, tip, dark);
    pushTri(tailBase, forkMid, [0.048, -0.002, -0.195], mid, dark, tip);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.computeVertexNormals();

    this.swiftMatHandle?.dispose();
    this.swiftMatHandle = createJerusalemSwiftMaterial(
      this.lighting.sunDirection,
      this.engineRenderer.supportsNodeMaterials(),
    );
    const count = 8;
    const mesh = new THREE.InstancedMesh(geo, this.swiftMatHandle.material, count);
    mesh.name = 'FX_JerusalemSwifts';
    mesh.frustumCulled = false;

    this.swiftOrbits = [];
    for (let i = 0; i < count; i++) {
      this.swiftOrbits.push({
        cx: (this.particleRng.next() - 0.5) * 8.0,
        cy: 9.8 + this.particleRng.next() * 7.2,
        cz: -14.0 - this.particleRng.next() * 24.0,
        rx: 5.5 + this.particleRng.next() * 6.5,
        rz: 4.5 + this.particleRng.next() * 6.0,
        speed: (0.28 + this.particleRng.next() * 0.22) * (i % 2 === 0 ? 1 : -1),
        phase: this.particleRng.next() * Math.PI * 2.0,
        scale: 0.95 + this.particleRng.next() * 0.42,
      });
    }
    this.jerusalemSwifts = mesh;
    this.scene.add(mesh);
  }

  private createWaterSplashParticles(origin: THREE.Vector3): void {
    const count = 38;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = origin.x + (this.particleRng.next() - 0.5) * 0.045;
      positions[i * 3 + 1] = origin.y - (i / count) * 0.2;
      positions[i * 3 + 2] = origin.z + (this.particleRng.next() - 0.5) * 0.045;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xf0f8fb,
      size: 0.032,
      map: createSoftParticleSprite(),
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.waterDroplets = new THREE.Points(geo, mat);
    this.waterDroplets.name = 'FX_WaterDroplets';
    this.scene.add(this.waterDroplets);
  }

  private disposePoints(points: THREE.Points | null): void {
    if (!points) return;
    points.geometry.dispose();
    const mat = points.material as THREE.PointsMaterial;
    mat.map?.dispose();
    mat.dispose();
  }

  private buildProtectedTextureSet(): Set<THREE.Texture> {
    const skip = this.lighting.getProtectedTextures();
    for (const tex of this.assetLoader.getProtectedTextures(this.currentSceneId)) {
      skip.add(tex);
    }
    return skip;
  }

  private clearCurrentScene(): void {
    this.loadGeneration += 1;
    this.setBackgroundUpgradeDeferred(false);

    for (const mx of this.mixers) {
      mx.stopAllAction();
      mx.uncacheRoot(mx.getRoot());
    }
    this.mixers = [];
    this.environmentMixer = null;
    this.characterClips.clear();

    for (const handle of this.waterHandles) {
      handle.dispose();
    }
    this.waterHandles = [];

    const skipTextures = this.buildProtectedTextureSet();

    for (const sc of this.standaloneCharacters) {
      this.scene.remove(sc.root);
      disposeObject3D(sc.root, skipTextures);
    }
    this.standaloneCharacters = [];

    if (this.environmentRoot) {
      this.scene.remove(this.environmentRoot);
      disposeObject3D(this.environmentRoot, skipTextures);
      this.environmentRoot = null;
    }

    if (this.waterDroplets) {
      this.scene.remove(this.waterDroplets);
      this.disposePoints(this.waterDroplets);
      this.waterDroplets = null;
    }
    if (this.dustMotes) {
      this.scene.remove(this.dustMotes);
      this.disposePoints(this.dustMotes);
      this.dustMotes = null;
    }
    if (this.airMotes) {
      this.scene.remove(this.airMotes);
      this.disposePoints(this.airMotes);
      this.airMotes = null;
    }
    if (this.aliyahSunMotes) {
      this.scene.remove(this.aliyahSunMotes);
      this.disposePoints(this.aliyahSunMotes);
      this.aliyahSunMotes = null;
    }
    if (this.tamidAltarSmoke) {
      this.scene.remove(this.tamidAltarSmoke);
      this.disposePoints(this.tamidAltarSmoke);
      this.tamidAltarSmoke = null;
    }
    if (this.jerusalemSwifts) {
      this.scene.remove(this.jerusalemSwifts);
      this.jerusalemSwifts.geometry.dispose();
      this.swiftMatHandle?.dispose();
      this.swiftMatHandle = null;
      this.jerusalemSwifts = null;
    }
    this.swiftOrbits = [];

    for (const lmTex of this.activeLightmapTextures) {
      if (!skipTextures.has(lmTex)) {
        lmTex.dispose();
      }
    }
    this.activeLightmapTextures.clear();

    this.lighting.clearSceneResources();
    if (this.currentSceneId) {
      this.assetLoader.evictScene(this.currentSceneId);
    }

    this.currentSceneId = null;
    this.loadedEnvUrl = null;
    this.groundAoTex = null;
    this.groundLightmapEntries = [];
    this.clothMeshes = [];
    this.foliageMeshes = [];
    this.lodManager.clear();
    this.nodes = this.createEmptyIndex();
  }

  private createEmptyIndex(): IndexedSceneNodes {
    return {
      envMeshes: [],
      propMeshes: [],
      navMeshes: [],
      colMeshes: [],
      pois: new Map(),
      cams: new Map(),
      audioNodes: new Map(),
      characters: new Map(),
      spawnPlayer: null,
    };
  }
}

/**
 * Extracts and safely clones a single character subtree from a loaded GLTF scene (Fix H1).
 * - If `gltfScene` is a shared/legacy bundle containing a named node `characterId` (e.g.
 *   `legacy/innenhof.glb`), ONLY that character subtree is cloned via `SkeletonUtils.clone`,
 *   preventing the legacy courtyard geometry from being mounted over the M2 environment and
 *   preventing in-place mutation of the cached `gltf.scene`.
 * - If `gltfScene` is a standalone character GLB (M3+), clones `gltfScene` cleanly and assigns `characterId`.
 */
export function extractCharacterSubtree(
  gltfScene: THREE.Object3D,
  characterId: string,
): THREE.Object3D {
  const named = gltfScene.getObjectByName(characterId);
  const source = named && named !== gltfScene ? named : gltfScene;
  const cloned = SkeletonUtils.clone(source);
  cloned.name = characterId;
  return cloned;
}

/**
 * Selects only the animation clips relevant to an extracted character subtree (Fix H1).
 * Keeps `defaultClipName` (when present) and any clip whose tracks target a node inside `node`.
 */
export function selectCharacterClips(
  node: THREE.Object3D,
  animations: THREE.AnimationClip[],
  defaultClipName?: string,
): THREE.AnimationClip[] {
  if (animations.length === 0) return [];

  const nodeNames = new Set<string>();
  node.traverse((obj) => {
    if (obj.name) nodeNames.add(obj.name);
  });

  const matched = animations.filter((clip) => {
    if (defaultClipName && clip.name === defaultClipName) return true;
    return clip.tracks.some((track) => {
      const targetName = track.name.split('.')[0];
      return Boolean(targetName && nodeNames.has(targetName));
    });
  });

  return matched.length > 0 ? matched : animations;
}

/**
 * Retargets a shared 56-bone master animation clip from `srcSkeletonRoot` (`master_clips.glb`)
 * onto a target character rig `targetRoot` with different anatomical proportions/bind pose:
 * - Drops all `.scale` tracks and all non-`Hips` `.position` tracks so male/female bone
 *   offsets (e.g. `Shoulder_L/R`, `Neck`, `Head`) are never overwritten by the template rig.
 * - Rebases `Hips.position` as height-scaled delta around the target's own rest hip height.
 * - Rebases every bone `.quaternion` track via `q_out = q_rest_tgt * inv(q_rest_src) * q_anim`
 *   so local pose rotations layer cleanly on top of each character's exact bind pose.
 */
export function retargetSharedClipForCharacter(
  clip: THREE.AnimationClip,
  srcSkeletonRoot: THREE.Object3D | null,
  targetRoot: THREE.Object3D,
): THREE.AnimationClip {
  const srcNodes = new Map<string, THREE.Object3D>();
  const tgtNodes = new Map<string, THREE.Object3D>();
  if (srcSkeletonRoot) {
    srcSkeletonRoot.traverse((obj) => {
      if (obj.name && !srcNodes.has(obj.name)) srcNodes.set(obj.name, obj);
    });
  }
  targetRoot.traverse((obj) => {
    if (obj.name && !tgtNodes.has(obj.name)) tgtNodes.set(obj.name, obj);
  });

  const outTracks: THREE.KeyframeTrack[] = [];
  const qRebase = new THREE.Quaternion();
  const qSrcInv = new THREE.Quaternion();
  const qAnim = new THREE.Quaternion();
  const qOut = new THREE.Quaternion();
  const qPrev = new THREE.Quaternion();

  for (const track of clip.tracks) {
    const dotIdx = track.name.lastIndexOf('.');
    if (dotIdx <= 0) continue;
    const boneName = track.name.slice(0, dotIdx);
    const prop = track.name.slice(dotIdx + 1);
    const tgtNode = tgtNodes.get(boneName);
    if (!tgtNode) continue;

    if (prop === 'scale') {
      continue;
    }

    if (prop === 'position') {
      // Preserve every character's own bone lengths/offsets; only retarget root Hips delta
      if (boneName !== 'Hips') continue;
      const srcNode = srcNodes.get(boneName);
      if (!srcNode) continue;
      const srcRest = srcNode.position;
      const tgtRest = tgtNode.position;
      const heightRatio = srcRest.y > 0.1 ? tgtRest.y / srcRest.y : 1.0;
      const srcVals = track.values;
      const outVals = new Float32Array(srcVals.length);
      for (let i = 0; i < srcVals.length; i += 3) {
        outVals[i + 0] = tgtRest.x + (srcVals[i + 0] - srcRest.x) * heightRatio;
        outVals[i + 1] = tgtRest.y + (srcVals[i + 1] - srcRest.y) * heightRatio;
        outVals[i + 2] = tgtRest.z + (srcVals[i + 2] - srcRest.z) * heightRatio;
      }
      outTracks.push(
        new THREE.VectorKeyframeTrack(track.name, Float32Array.from(track.times), outVals),
      );
      continue;
    }

    if (prop === 'quaternion') {
      const srcNode = srcNodes.get(boneName);
      const srcVals = track.values;
      const outVals = new Float32Array(srcVals.length);
      if (srcNode) {
        qSrcInv.copy(srcNode.quaternion).invert();
        qRebase.copy(tgtNode.quaternion).multiply(qSrcInv);
        for (let i = 0; i < srcVals.length; i += 4) {
          qAnim.set(srcVals[i], srcVals[i + 1], srcVals[i + 2], srcVals[i + 3]);
          qOut.copy(qRebase).multiply(qAnim).normalize();
          if (i > 0 && qOut.dot(qPrev) < 0) {
            qOut.set(-qOut.x, -qOut.y, -qOut.z, -qOut.w);
          }
          qPrev.copy(qOut);
          outVals[i + 0] = qOut.x;
          outVals[i + 1] = qOut.y;
          outVals[i + 2] = qOut.z;
          outVals[i + 3] = qOut.w;
        }
      } else {
        outVals.set(srcVals);
      }
      outTracks.push(
        new THREE.QuaternionKeyframeTrack(track.name, Float32Array.from(track.times), outVals),
      );
    }
  }

  return new THREE.AnimationClip(clip.name, clip.duration, outTracks);
}

