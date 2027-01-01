import * as THREE from 'three';
import {
  WebGPURenderer,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  MeshPhysicalNodeMaterial,
} from 'three/webgpu';
import {
  attribute,
  cameraPosition,
  clamp,
  color,
  cross,
  dFdx,
  dFdy,
  dot,
  equirectUV,
  exp,
  faceDirection,
  float,
  inverseSqrt,
  length,
  lights,
  luminance,
  max,
  mix,
  mx_noise_float,
  normalMap,
  normalView,
  normalWorld,
  normalize,
  positionView,
  positionWorld,
  pow,
  reflect,
  select,
  shadow,
  sin,
  smoothstep,
  texture,
  time,
  transformedNormalWorld,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
  fovVerticalDeg: number;
  eyeHeight?: number;
}

interface LightingManifest {
  lightmapScale: number;
  reflectionProbe?: string;
  wellReflectionProbe?: string;
  waterRippleCenter?: [number, number, number];
  messengerAssetBase?: string;
  atlases: Record<string, string[]>;
  sun: {
    positionDirection: [number, number, number];
    intensity: number;
    color: string;
  };
  lightProbeSH: number[][];
  camera: CameraPreset;
  cameras?: Record<string, CameraPreset>;
  headCloseupCamera?: CameraPreset;
  messengerSpawn?: [number, number, number];
  messengerRotYDeg?: number;
}

export interface SpikeMetrics {
  ready: boolean;
  backend: string;
  tier: 'low' | 'medium' | 'high';
  view: 'courtyard' | 'closeup';
  triangles: number;
  drawCalls: number;
  envTriangles: number;
  npcTriangles: number;
  reflectionProbeActive: boolean;
  localShadowFrustumSize: number;
  aoMaterialsWired: number;
  morphTargetsCount: number;
  canvasCopyNonEmpty: boolean;
  samplePixelLuma: number;
  samplePixelSpread: number;
  captureStreamActive: boolean;
  captureStreamTracks: number;
  mediaRecorderSupportedMime: string;
  mediaRecorderBytes: number;
  nodeMaterialsOnly: boolean;
}

declare global {
  interface Window {
    __spikeMetrics?: SpikeMetrics;
    __setSpikeView?: (view: 'courtyard' | 'closeup') => void;
  }
}

const params = new URLSearchParams(window.location.search);
const sceneMode = params.get('scene') === 'm2' ? 'm2' : 'spike';
const charsMode = params.get('chars') === 'm3_all' ? 'm3_all' : params.get('chars') === 'm3' ? 'm3' : '';
const isM3Mode = charsMode === 'm3' || charsMode === 'm3_all';
const camParam = params.get('cam') ?? '';
const initialView = (params.get('view') === 'closeup' ? 'closeup' : 'courtyard') as 'courtyard' | 'closeup';
const initialTier = (
  params.get('tier') === 'low' || params.get('tier') === 'medium' || params.get('tier') === 'high'
    ? params.get('tier')
    : window.innerWidth <= 480
      ? 'medium'
      : 'high'
) as 'low' | 'medium' | 'high';
const forceWebGL = params.get('backend') === 'webgl2';
const hideHud = params.get('hud') === '0';
const hideNpcInCourtyard =
  isM3Mode
    ? false
    : params.get('hideNpc') === '1' || (sceneMode === 'm2' && params.get('showNpc') !== '1');

const TIER_PATHS: Record<'low' | 'medium' | 'high', { suffix: string; lmDir: string }> = {
  low: { suffix: 'low', lmDir: '512' },
  medium: { suffix: 'med', lmDir: '1k' },
  high: { suffix: 'high', lmDir: '2k' },
};

async function main(): Promise<void> {
  const hudEl = document.getElementById('hud')!;
  const metricsEl = document.getElementById('metrics')!;
  const pipWrap = document.getElementById('pip-wrap')!;
  const btnPip = document.getElementById('btn-pip')!;
  const canvas = document.getElementById('viewport-canvas') as HTMLCanvasElement;
  const compCanvas = document.getElementById('compositing-canvas') as HTMLCanvasElement;
  const ctx2d = compCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx2d) throw new Error('2D compositing context unavailable');

  if (hideHud) hudEl.classList.add('hidden');
  if (params.get('pip') === '1') pipWrap.classList.add('visible');

  btnPip.addEventListener('click', () => {
    pipWrap.classList.toggle('visible');
    btnPip.classList.toggle('active', pipWrap.classList.contains('visible'));
  });

  // 1. Initialize Three.js WebGPURenderer (automatic WebGL2 fallback when WebGPU is unavailable or ?backend=webgl2)
  const renderer = new WebGPURenderer({
    canvas,
    antialias: true,
    forceWebGL,
  });
  await renderer.init();

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, initialTier === 'low' ? 1.0 : initialTier === 'medium' ? 1.5 : 2.0),
  );
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const backendName =
    (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend === true ? 'WebGPU' : 'WebGL2-Fallback';

  // 2. Load calibrated scene lighting manifest
  const manifestUrl =
    sceneMode === 'm2'
      ? '/scenes/hof-am-brunnen/lighting.json'
      : '/scenes/hof-am-brunnen/spike/lighting.json';
  const manifestRes = await fetch(manifestUrl);
  if (!manifestRes.ok) throw new Error(`Failed to load ${manifestUrl} (${manifestRes.status})`);
  const lighting = (await manifestRes.json()) as LightingManifest;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    lighting.camera.fovVerticalDeg,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.05,
    260,
  );

  // 3. Build TSL Clear Spring Sky Dome (calibrated to morning_sky.hdr under neutral AgX — crisp cerulean blue, no fog, no god rays)
  const sunDirVec = new THREE.Vector3(...lighting.sun.positionDirection).normalize();
  const sunDirNode = vec3(sunDirVec.x, sunDirVec.y, sunDirVec.z);

  const skyGeo = new THREE.SphereGeometry(195, 32, 20);
  const skyMat = new MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
  const skyViewDir = positionWorld.normalize();
  const skyElev = clamp(skyViewDir.y, 0.0, 1.0);
  const horizonCol = color(0xeaecef).mul(1.16);
  const midSkyCol = color(0x9ec0dc).mul(0.98);
  const zenithCol = color(0x5587b8).mul(0.86);
  const lowSky = mix(horizonCol, midSkyCol, smoothstep(float(0.0), float(0.24), skyElev));
  const baseSky = mix(lowSky, zenithCol, smoothstep(float(0.18), float(0.82), skyElev));
  const sunCos = clamp(dot(skyViewDir, sunDirNode), 0.0, 1.0);
  const sunHalo = pow(sunCos, 8.0).mul(0.22).add(pow(sunCos, 48.0).mul(0.36));
  const horizonBand = exp(skyElev.negate().mul(7.5)).mul(0.08);
  const cloudUV = skyViewDir.xz.div(max(skyViewDir.y, float(0.18))).mul(1.35);
  const cloudNoise = mx_noise_float(vec3(cloudUV.x, float(0.0), cloudUV.y));
  const cloudDetail = mx_noise_float(vec3(cloudUV.x.mul(2.4), float(1.7), cloudUV.y.mul(2.1)));
  const cloudMask = smoothstep(float(0.36), float(0.82), cloudNoise.mul(0.72).add(cloudDetail.mul(0.28)))
    .mul(smoothstep(float(0.08), float(0.32), skyElev))
    .mul(0.16);
  const skyWithSun = baseSky
    .add(color(0xfff5e4).mul(sunHalo))
    .add(color(0xedeae2).mul(horizonBand));
  skyMat.colorNode = mix(skyWithSun, color(0xf7f7f5).mul(1.08), cloudMask);
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.name = 'ENV_SkyDome';
  scene.add(skyMesh);

  // 4. Dedicated Local Real-Time Sun Shadow Frustum
  // - Hero M3 close-ups: tight 1024x1024 (±1.95 m) around Messenger & Listener for crisp facial self-shadows
  // - Pure M2 courtyard views: courtyard-wide shadow frustum so pergola/walls shade workbench & wood shavings naturally
  const npcSpawnVec = new THREE.Vector3(...(lighting.messengerSpawn ?? [-0.18, -0.012, 0.92]));
  const isM2CourtyardWide = sceneMode === 'm2' && !isM3Mode && hideNpcInCourtyard;
  const shadowFocus =
    isM3Mode
      ? new THREE.Vector3(-0.22, 1.05, 1.38)
      : isM2CourtyardWide
        ? new THREE.Vector3(0.0, 1.0, -2.5)
        : new THREE.Vector3(npcSpawnVec.x + 0.15, npcSpawnVec.y + 1.05, npcSpawnVec.z + 0.05);

  const sunLight = new THREE.DirectionalLight(
    new THREE.Color(lighting.sun.color),
    lighting.sun.intensity * (isM3Mode ? 0.72 : 0.56),
  );
  sunLight.position.copy(shadowFocus).addScaledVector(sunDirVec, isM2CourtyardWide ? 18.0 : 12.0);
  sunLight.target.position.copy(shadowFocus);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(isM2CourtyardWide && initialTier === 'high' ? 2048 : 1024, isM2CourtyardWide && initialTier === 'high' ? 2048 : 1024);
  sunLight.shadow.camera.near = isM2CourtyardWide ? 1.0 : 2.0;
  sunLight.shadow.camera.far = isM2CourtyardWide ? 36.0 : 22.0;
  const frustumHalf = isM2CourtyardWide ? 8.5 : isM3Mode ? 1.95 : 1.85;
  sunLight.shadow.camera.left = -frustumHalf;
  sunLight.shadow.camera.right = frustumHalf;
  sunLight.shadow.camera.top = isM2CourtyardWide ? 8.5 : 1.95;
  sunLight.shadow.camera.bottom = isM2CourtyardWide ? -8.5 : -1.65;
  sunLight.shadow.bias = isM2CourtyardWide ? -0.0008 : -0.0014;
  sunLight.shadow.normalBias = isM2CourtyardWide ? 0.025 : 0.032;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Reusable TSL real-time shadow lookup for casting NPC_Messenger's local 1024x1024 shadow directly onto lightmapped ENV_Ground!
  const localSunShadowNode = shadow(sunLight);

  // L2 Spherical Harmonics LightProbe (ambient courtyard sky/limestone bounce for NPC & foreground props)
  const lightProbe = new THREE.LightProbe();
  for (let i = 0; i < 9 && i < lighting.lightProbeSH.length; i++) {
    const [r, g, b] = lighting.lightProbeSH[i];
    lightProbe.sh.coefficients[i].set(r, g, b);
  }
  lightProbe.intensity = isM3Mode ? 0.88 : 0.64;
  scene.add(lightProbe);

  // 5. Setup KTX2 + Meshopt + GLTF Loaders
  const ktx2Loader = new KTX2Loader();
  ktx2Loader.setTranscoderPath('/basis/');
  ktx2Loader.detectSupport(renderer);

  const gltfLoader = new GLTFLoader();
  gltfLoader.setKTX2Loader(ktx2Loader);
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);

  const tierCfg = TIER_PATHS[initialTier];
  const sceneBase = sceneMode === 'm2' ? '/scenes/hof-am-brunnen' : '/scenes/hof-am-brunnen/spike';
  const lmBase = `${sceneBase}/lightmaps/${tierCfg.lmDir}`;
  const npcAssetBase = lighting.messengerAssetBase ?? 'messenger_master';
  const probeUrl = lighting.reflectionProbe ?? `${sceneBase}/trough_reflection_probe.ktx2`;
  const wellProbeUrl = lighting.wellReflectionProbe ?? null;

  const atlasNames = Object.keys(lighting.atlases ?? {});
  const [atlasList, reflectionProbeTex, wellProbeTex, envGltf, npcGltf, listenerGltf] = await Promise.all([
    Promise.all(
      atlasNames.map(async (atlasName) => {
        const tex = await ktx2Loader.loadAsync(`${lmBase}/${atlasName}.ktx2`);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.flipY = false;
        tex.needsUpdate = true;
        return [atlasName, tex] as const;
      }),
    ),
    ktx2Loader.loadAsync(probeUrl),
    wellProbeUrl ? ktx2Loader.loadAsync(wellProbeUrl) : Promise.resolve(null),
    gltfLoader.loadAsync(`${sceneBase}/env_${tierCfg.suffix}.glb`),
    hideNpcInCourtyard
      ? Promise.resolve(null)
      : isM3Mode
        ? gltfLoader.loadAsync(
            `/scenes/hof-am-brunnen/chars/${initialTier === 'low' ? 'messenger_lod1.glb' : 'messenger.glb'}`,
          )
        : gltfLoader.loadAsync(`/scenes/hof-am-brunnen/spike/${npcAssetBase}_${tierCfg.suffix}.glb`),
    isM3Mode
      ? gltfLoader.loadAsync(
          `/scenes/hof-am-brunnen/chars/${initialTier === 'low' ? 'listener_lod1.glb' : 'listener.glb'}`,
        )
      : Promise.resolve(null),
  ]);

  reflectionProbeTex.colorSpace = THREE.SRGBColorSpace;
  reflectionProbeTex.flipY = false;
  reflectionProbeTex.wrapS = THREE.RepeatWrapping;
  reflectionProbeTex.wrapT = THREE.ClampToEdgeWrapping;
  reflectionProbeTex.needsUpdate = true;

  const activeWellProbe = wellProbeTex ?? reflectionProbeTex;
  if (wellProbeTex) {
    wellProbeTex.colorSpace = THREE.SRGBColorSpace;
    wellProbeTex.flipY = false;
    wellProbeTex.wrapS = THREE.RepeatWrapping;
    wellProbeTex.wrapT = THREE.ClampToEdgeWrapping;
    wellProbeTex.needsUpdate = true;
  }

  // Map mesh/object names to their lightmap atlas
  const objectToAtlas = new Map<string, THREE.Texture>();
  const atlasTexMap = new Map<string, THREE.Texture>(atlasList);
  for (const [atlasName, objNames] of Object.entries(lighting.atlases ?? {})) {
    const tex = atlasTexMap.get(atlasName);
    if (!tex) continue;
    for (const objName of objNames) {
      objectToAtlas.set(objName, tex);
    }
  }

  const lmScaleNode = float(lighting.lightmapScale);
  const noLightsNode = lights([]);

  // Epsilon-guarded tangent-space normal perturbation (prevents NaN/#000000 speckles on degenerate UVs in r174).
  const safeNormalMap = (
    texNode: ReturnType<typeof texture>,
    uvNode: ReturnType<typeof uv>,
    scaleNode: ReturnType<typeof vec2>,
  ) => {
    const rawN = texNode.xyz.mul(2.0).sub(1.0);
    const mapN = vec3(rawN.xy.mul(scaleNode), rawN.z);
    const q0 = dFdx(positionView);
    const q1 = dFdy(positionView);
    const st0 = dFdx(uvNode);
    const st1 = dFdy(uvNode);
    const N = normalize(normalView);
    const q1perp = cross(q1, N);
    const q0perp = cross(N, q0);
    const T = q1perp.mul(st0.x).add(q0perp.mul(st1.x));
    const B = q1perp.mul(st0.y).add(q0perp.mul(st1.y));
    const det = max(dot(T, T), dot(B, B));
    const valid = det.greaterThan(float(1e-10));
    const s = faceDirection.mul(inverseSqrt(max(det, float(1e-10))));
    const perturbed = normalize(T.mul(mapN.x.mul(s)).add(B.mul(mapN.y.mul(s))).add(N.mul(mapN.z)));
    return select(valid, perturbed, N);
  };

  // Exact equirectangular orientation mapping for Blender Cycles baked local reflection probes (flipY=false):
  const sampleLocalProbe = (reflDir: ReturnType<typeof vec3>) => {
    const probeDir = vec3(reflDir.z.negate(), reflDir.y.negate(), reflDir.x);
    return texture(reflectionProbeTex, equirectUV(probeDir)).rgb;
  };
  const sampleWellProbe = (reflDir: ReturnType<typeof vec3>) => {
    const probeDir = vec3(reflDir.z.negate(), reflDir.y.negate(), reflDir.x);
    return texture(activeWellProbe, equirectUV(probeDir)).rgb;
  };

  function resolveEnvAtlas(obj: THREE.Object3D): THREE.Texture | null {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      const cleanName = cur.name.replace(/\.\d+$/, '');
      if (objectToAtlas.has(cleanName)) return objectToAtlas.get(cleanName)!;
      for (const [k, tex] of objectToAtlas.entries()) {
        if (cur.name.startsWith(k)) return tex;
      }
      cur = cur.parent;
    }
    return null;
  }

  let envTriangles = 0;
  let npcTriangles = 0;
  let aoMaterialsWired = 0;
  let morphTargetsCount = 0;

  const rc = lighting.waterRippleCenter ?? [0.702, 0.442, 1.174];
  const rippleCenterXZ = vec2(rc[0], rc[2]);

  envGltf.scene.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    if (child.name.startsWith('NAV_') || child.name.startsWith('COL_')) {
      child.visible = false;
      return;
    }
    const geom = child.geometry as THREE.BufferGeometry;
    const triCount = geom.index ? geom.index.count / 3 : (geom.attributes.position?.count ?? 0) / 3;
    const instCount = child instanceof THREE.InstancedMesh ? child.count : 1;
    envTriangles += triCount * instCount;

    const srcMat = child.material as THREE.MeshStandardMaterial;
    const matName = srcMat?.name ?? '';
    const hasVertexColor = Boolean(geom.attributes.color);
    const hasUV1 = Boolean(geom.attributes.uv1);
    const atlasTex = resolveEnvAtlas(child);

    // 5a. Translucent Glossy Water Stream & Splash Crown (Refraction/Fresnel + Local Reflection Probe Glint!)
    if (
      child.name.includes('WaterStream') ||
      child.name.includes('WaterSplash') ||
      matName.includes('WaterStream') ||
      matName.includes('WaterSplash')
    ) {
      const isSplash = child.name.includes('WaterSplash') || matName.includes('WaterSplash');
      const streamMat = new MeshPhysicalNodeMaterial({
        transparent: true,
        depthWrite: false,
        roughness: 0.018,
        metalness: 0.0,
        ior: 1.333,
        clearcoat: 1.0,
        clearcoatRoughness: 0.01,
        side: THREE.DoubleSide,
      });
      const viewI = positionWorld.sub(cameraPosition).normalize();
      const flowRipple = sin(positionWorld.y.mul(68.0).add(time.mul(22.0))).mul(0.5).add(0.5);
      const fineRipple = mx_noise_float(positionWorld.mul(28.0).add(vec3(0.0, time.mul(10.0), 0.0)));
      const nStream = normalWorld
        .add(vec3(fineRipple.sub(0.5).mul(0.18), flowRipple.sub(0.5).mul(0.12), fineRipple.sub(0.5).mul(0.18)))
        .normalize();
      const reflDir = reflect(viewI, nStream);
      const probeCol = sampleLocalProbe(reflDir);
      const ndv = clamp(max(dot(viewI.negate(), nStream), 0.0), 0.0, 1.0);
      const fres = clamp(float(0.08).add(float(0.92).mul(pow(float(1.0).sub(ndv), 3.0))), 0.08, 0.96);
      const sunSpec = pow(clamp(dot(reflect(sunDirNode.negate(), nStream), viewI.negate()), 0.0, 1.0), 42.0);
      const waterTint = isSplash ? color(0xdce6ec) : color(0xc2d1d7);
      streamMat.colorNode = mix(waterTint.mul(0.28), probeCol, float(0.75));
      streamMat.emissiveNode = probeCol
        .mul(fres.mul(isSplash ? 0.85 : 0.72))
        .add(color(0xfffaf0).mul(sunSpec.mul(isSplash ? 1.5 : 1.15).add(flowRipple.mul(0.14))));
      streamMat.opacityNode = isSplash
        ? clamp(float(0.42).add(fres.mul(0.45)).add(sunSpec.mul(0.35)), 0.35, 0.92)
        : clamp(float(0.20).add(fres.mul(0.54)).add(flowRipple.mul(0.10)), 0.18, 0.82);
      child.material = streamMat;
      return;
    }

    // 5b. Trough, Well & Mikveh Water Surfaces -> Pure TSL Local Reflection Probes + Mineral-Dark Depth + Animated Ripples!
    if (
      matName.includes('TroughWater') ||
      matName.includes('WellWater') ||
      child.name.includes('WaterTrough_Surface') ||
      child.name.includes('WaterSurface') ||
      child.name.includes('CourtyardWell_Water') ||
      child.name.includes('Well_Water') ||
      child.name.includes('Mikveh_Water')
    ) {
      const isWellWater = child.name.includes('Well_Water') || child.name.includes('CourtyardWell_Water');
      const isMikvehWater = child.name.includes('Mikveh_Water');
      const waterMat = new MeshStandardNodeMaterial({
        roughness: 0.025,
        metalness: 0.0,
      });
      const organicDist = length(positionWorld.xz.sub(rippleCenterXZ)).add(
        mx_noise_float(positionWorld.mul(4.5).add(vec3(time.mul(0.25), 0.0, 0.0))).sub(0.5).mul(0.035),
      );
      const ringWave = isWellWater || isMikvehWater
        ? float(0.0)
        : sin(organicDist.mul(46.0).sub(time.mul(4.6))).mul(exp(organicDist.negate().mul(3.8)));
      const microWave = mx_noise_float(
        positionWorld.mul(11.5).add(vec3(time.mul(0.38), 0.0, time.mul(-0.28))),
      ).sub(0.5);
      const dirToCenter = positionWorld.xz.sub(rippleCenterXZ).normalize();
      const waveNx = dirToCenter.x.mul(ringWave.mul(0.032)).add(microWave.mul(0.022));
      const waveNz = dirToCenter.y.mul(ringWave.mul(0.032)).add(microWave.mul(0.022));
      const waveN = vec3(waveNx, float(1.0), waveNz).normalize();
      waterMat.normalNode = waveN;

      const viewI = positionWorld.sub(cameraPosition).normalize();
      const reflDir = reflect(viewI, waveN);
      const probeReflect = (isWellWater || isMikvehWater ? sampleWellProbe(reflDir) : sampleLocalProbe(reflDir)).mul(1.24);

      // Schlick Fresnel (water IOR 1.333) with bright morning sky reflection
      const ndv = clamp(max(dot(viewI.negate(), waveN), 0.0), 0.0, 1.0);
      const fresnel = clamp(float(0.14).add(float(0.86).mul(pow(float(1.0).sub(ndv), 3.0))), 0.14, 0.96);

      const deepWater = isMikvehWater ? color(0x162426) : isWellWater ? color(0x0f1819) : color(0x182728);
      const impactFoam = isWellWater || isMikvehWater ? float(0.0) : exp(organicDist.negate().mul(30.0)).mul(0.30);
      const sunGlint = pow(clamp(dot(reflect(sunDirNode.negate(), waveN), viewI.negate()), 0.0, 1.0), 150.0).mul(1.50);

      waterMat.colorNode = deepWater;
      waterMat.emissiveNode = mix(deepWater.mul(0.54), probeReflect, fresnel.mul(0.95))
        .add(color(0xe4edf2).mul(impactFoam))
        .add(color(0xfff7ea).mul(sunGlint));
      waterMat.roughnessNode = float(0.024);
      child.material = waterMat;
      return;
    }

    // 5c. Static ENV_* architecture, plaster, doorway interior & ground with Cycles Lightmap on uv(1) + Wetness Sheen!
    if (atlasTex && hasUV1) {
      const envNodeMat = new MeshStandardNodeMaterial({
        roughness: 0.9,
        metalness: 0.0,
      });
      envNodeMat.lightsNode = noLightsNode;

      const uv0 = uv(0);
      const uv1 = uv(1);

      let baseCol = srcMat.map
        ? child.name.startsWith('ENV_Aliyah_') && srcMat.color
          ? texture(srcMat.map, uv0).rgb.mul(color(srcMat.color))
          : texture(srcMat.map, uv0).rgb
        : color(srcMat.color ?? 0xc4bcae);

      const macroNoise = mx_noise_float(positionWorld.mul(0.85));
      const vCol = hasVertexColor ? attribute('color', 'vec3') : vec3(0.5, 0.0, 0.4);
      const varFactor = clamp(macroNoise.add(vCol.x).mul(0.5), 0.0, 1.0);
      baseCol = baseCol.mul(mix(float(0.88), float(1.12), varFactor));

      const isEarth = matName.includes('Earth') || child.name.includes('Ground');
      const isTrough = child.name.includes('WaterTrough') || matName.includes('Trough');
      const isTimber = matName.includes('Timber') || matName.includes('OliveWood') || child.name.includes('Timber') || child.name.includes('Doorway');
      const isAliyah = child.name.startsWith('ENV_Aliyah_');
      const wearStrength = isEarth ? 0.03 : isAliyah ? 0.06 : 0.16;
      const wearCol = isTimber ? color(0x6b6154) : color(0xbab2a4);
      baseCol = mix(baseCol, wearCol, clamp(vCol.z.mul(wearStrength), 0.0, 0.35));

      const dirtCol = isAliyah
        ? color(0x2d241c)
        : isEarth || isTrough
          ? color(0x3a2f27)
          : color(0x453d34);
      baseCol = mix(baseCol, dirtCol, clamp(vCol.y.mul(isTrough || isEarth ? 0.56 : isAliyah ? 0.52 : 0.40), 0.0, 0.68));

      if (srcMat.normalMap) {
        envNodeMat.normalNode = normalMap(texture(srcMat.normalMap, uv0), vec2(1.05, 1.05));
      }

      const isDimInterior = matName.includes('DimInterior') || child.name.includes('DimInterior') || child.name.includes('Interior');
      // Restored Cycles shadow depth: keep sunlit & mid-shadow contrast 100% crisp via max() toe,
      // gently lifting only dead-zero UV1-overlap quoin faces to cool sky-lit limestone shade!
      // Inside Aliyah, preserve warm indoor bounce with a tiny warm toe (never cold blue-grey!).
      const lmRaw = texture(atlasTex, uv1).rgb.mul(lmScaleNode);
      const safeSkyToe = isDimInterior
        ? vec3(0.012, 0.012, 0.014)
        : isAliyah
          ? vec3(0.022, 0.019, 0.015)
          : vec3(0.072, 0.08, 0.092);
      const lmIrr = max(lmRaw, safeSkyToe);

      const nDotLDetail = clamp(dot(transformedNormalWorld, sunDirNode), 0.12, 1.35);
      const nDotLGeom = clamp(dot(normalWorld, sunDirNode), 0.24, 1.05);
      const sunPresence = smoothstep(float(0.55), float(1.55), luminance(lmIrr));
      const detailRatio = mix(float(1.0), clamp(nDotLDetail.div(nDotLGeom), 0.68, 1.34), sunPresence.mul(0.72));

      let emissiveOut = baseCol.mul(lmIrr).mul(detailRatio);

      // Glistening wet moisture trickle outside trough rim & wet courtyard puddle + real-time NPC sun shadow on sunlit earth!
      if (isTrough || isEarth) {
        if (isEarth) {
          // Attenuate direct sunlight on ground right where NPC_Messenger casts her real-time 1024x1024 shadow,
          // preserving 100% of baked sky indirect bounce in shaded porch areas!
          const dynShadowAtten = mix(float(1.0), mix(float(0.42), float(1.0), localSunShadowNode), sunPresence);
          emissiveOut = emissiveOut.mul(dynShadowAtten);
          child.receiveShadow = true;
        }
        const wetMask = smoothstep(float(0.32), float(0.88), vCol.y);
        const viewI = positionWorld.sub(cameraPosition).normalize();
        const reflDir = reflect(viewI, transformedNormalWorld);
        const wetProbe = sampleLocalProbe(reflDir);
        const ndv = clamp(max(dot(viewI.negate(), transformedNormalWorld), 0.0), 0.0, 1.0);
        const wetFres = clamp(float(0.05).add(float(0.95).mul(pow(float(1.0).sub(ndv), 3.8))), 0.05, 0.85);
        const wetSun = pow(
          clamp(dot(reflect(sunDirNode.negate(), transformedNormalWorld), viewI.negate()), 0.0, 1.0),
          48.0,
        );
        emissiveOut = emissiveOut
          .add(wetProbe.mul(wetFres.mul(wetMask).mul(0.32)))
          .add(color(0xfffaf0).mul(wetSun.mul(wetMask).mul(0.20)));
      }

      const isMetalTrim = matName.includes('TempleGold') || child.name.includes('TempleGold');
      if (isMetalTrim) {
        envNodeMat.metalness = 0.55;
        envNodeMat.roughness = 0.36;
      }

      envNodeMat.colorNode = color(0x000000);
      envNodeMat.emissiveNode = isMetalTrim ? emissiveOut.mul(1.18) : emissiveOut;
      child.material = envNodeMat;
      if (isM2CourtyardWide && !isEarth && !child.name.includes('GroundStones') && !isDimInterior) {
        child.castShadow =
          child.name.includes('ENV_East_') ||
          child.name.includes('ENV_West_') ||
          child.name.includes('ENV_NorthSouth_ClayPlaster');
      }
      return;
    }

    // 5d. Dynamic / Foreground PROPS & ANIMALS -> TSL + Baked Object-AO + Cloth Sheen + Backlit Foliage!
    const convertPropMat = (sMat: THREE.MeshStandardMaterial): THREE.Material => {
      const mNm = sMat?.name ?? '';
      const isFoliage =
        mNm.includes('Leaf') ||
        mNm.includes('Foliage') ||
        mNm.includes('Flora_Atlas') ||
        mNm.includes('Blossom') ||
        mNm.includes('Herb') ||
        mNm.includes('Grass') ||
        mNm.includes('Chamomile') ||
        mNm.includes('Mustard');
      const isBark = mNm.includes('Bark');
      const isAnimalCoat =
        mNm === 'MAT_Goat_Coat' || mNm === 'MAT_Donkey_Coat';
      const isAnimalEye = mNm === 'MAT_Animal_Eye';
      const isBirdPlumage =
        mNm === 'MAT_Dove_Plumage' || mNm === 'MAT_Sparrow_Plumage';
      const isReptileScales = mNm === 'MAT_Hardun_Scales';
      const isAlphaCutout =
        sMat.alphaTest > 0 || mNm.includes('Cutout') || mNm.includes('Flora_Atlas');
      const alphaCutoff = sMat.alphaTest > 0 ? sMat.alphaTest : 0.30;
      const isFabric =
        mNm.includes('Cloth_') ||
        mNm.includes('Textile') ||
        child.name.includes('Cloth') ||
        child.name.includes('Curtain') ||
        child.name.includes('Cloak') ||
        mNm.includes('GoatHair');
      const isAliyahProp = child.name.startsWith('PROP_Aliyah_');
      const isDouble =
        isFoliage ||
        isAlphaCutout ||
        isFabric ||
        child.name.includes('Basket') ||
        child.name.includes('Straw') ||
        child.name.includes('Tuft') ||
        child.name.includes('Cloth') ||
        child.name.includes('Canopy') ||
        child.name.includes('Pergola') ||
        child.name.includes('Foliage') ||
        child.name.includes('Shavings') ||
        sMat.side === THREE.DoubleSide;
      const propMat = new MeshPhysicalNodeMaterial({
        roughness: isAnimalEye
          ? 0.04
          : isReptileScales
            ? 0.48
            : isFoliage
              ? 0.62
              : isBark
                ? 0.90
                : (sMat.roughness ?? 0.84),
        metalness: sMat.metalness ?? 0.0,
        clearcoat: isAnimalEye ? 1.0 : isReptileScales ? 0.16 : 0.0,
        clearcoatRoughness: isAnimalEye ? 0.025 : isReptileScales ? 0.40 : 0.0,
        sheen: isAnimalCoat ? 0.52 : isBirdPlumage ? 0.38 : isFabric ? 0.28 : 0.0,
        sheenRoughness: isAnimalCoat ? 0.62 : isBirdPlumage ? 0.58 : 0.82,
        alphaTest: isAlphaCutout ? alphaCutoff : 0.0,
        transparent: false,
        depthWrite: true,
        side: isDouble ? THREE.DoubleSide : THREE.FrontSide,
      });
      const uv0 = uv(0);
      const mapSample = sMat.map ? texture(sMat.map, uv0) : null;
      let pCol = mapSample ? mapSample.rgb : color(sMat.color ?? 0x9b745a);
      if (isAlphaCutout && mapSample) {
        propMat.opacityNode = mapSample.a;
      }
      if (sMat.map && sMat.color && (sMat.color.r < 0.99 || sMat.color.g < 0.99 || sMat.color.b < 0.99)) {
        pCol = pCol.mul(color(sMat.color));
      }

      // Evaluate baked in-situ Object-AO occlusionTexture on UV0!
      if (sMat.aoMap) {
        const aoVal = texture(sMat.aoMap, uv0).r;
        propMat.aoNode = aoVal;
        pCol = pCol.mul(mix(float(0.48), float(1.0), aoVal));
        aoMaterialsWired++;
      }

      if (isAliyahProp) {
        const indoorMat = new MeshStandardNodeMaterial({
          roughness: isFoliage ? 0.78 : 0.92,
          metalness: 0.0,
          alphaTest: isAlphaCutout ? alphaCutoff : 0.0,
          transparent: false,
          depthWrite: true,
          side: THREE.DoubleSide,
        });
        indoorMat.lightsNode = noLightsNode;
        if (isAlphaCutout && mapSample) {
          indoorMat.opacityNode = mapSample.a;
        }
        if (sMat.normalMap) {
          indoorMat.normalNode = safeNormalMap(texture(sMat.normalMap, uv0), uv0, vec2(0.85, 0.85));
        }
        const nUp = clamp(normalWorld.y.mul(0.5).add(0.5), 0.0, 1.0);
        const nSun = clamp(dot(normalWorld, sunDirNode).mul(0.5).add(0.5), 0.0, 1.0);
        const isWindowCurtain = child.name.includes('Curtain');
        const indoorIrr = isWindowCurtain
          ? mix(vec3(0.22, 0.195, 0.168), vec3(0.58, 0.525, 0.455), nSun.mul(0.75).add(nUp.mul(0.25)))
          : mix(vec3(0.068, 0.061, 0.052), vec3(0.155, 0.140, 0.118), nUp.mul(0.65).add(nSun.mul(0.35)));
        indoorMat.colorNode = color(0x000000);
        indoorMat.emissiveNode = pCol.mul(indoorIrr);
        return indoorMat;
      }

      if (hasVertexColor && !child.name.includes('ANIMAL_') && !isAliyahProp && !isFoliage) {
        const vc = attribute('color', 'vec3');
        const cavityAO = mix(float(0.32), float(1.0), smoothstep(float(0.08), float(0.65), vc.z));
        pCol = pCol.mul(cavityAO);
        pCol = mix(pCol, color(0x2b221b), clamp(vc.y.mul(0.35), 0.0, 0.55));
        if (mNm.includes('Terracotta')) {
          const baseR = sMat.roughnessMap ? texture(sMat.roughnessMap, uv0).g : float(0.80);
          propMat.roughnessNode = clamp(baseR.sub(vc.y.mul(0.48)), 0.16, 0.92);
        }
      } else if (sMat.roughnessMap) {
        propMat.roughnessNode = texture(sMat.roughnessMap, uv0).g;
      }

      propMat.colorNode = pCol;
      if (sMat.normalMap) {
        const nScale = isReptileScales ? 1.15 : isAnimalCoat ? 0.95 : isFoliage ? 0.68 : isBark ? 1.15 : 0.85;
        propMat.normalNode = safeNormalMap(texture(sMat.normalMap, uv0), uv0, vec2(nScale, nScale));
      }
      if (isAnimalCoat || isBirdPlumage) {
        const viewDir = cameraPosition.sub(positionWorld).normalize();
        const nNorm = normalWorld.normalize();
        const ndotv = clamp(dot(nNorm, viewDir), 0.0, 1.0);
        const fresnel = pow(max(float(1.0).sub(ndotv), float(1e-4)), 2.7);
        const sunWrap = clamp(dot(nNorm, sunDirNode).mul(0.5).add(0.5), 0.0, 1.0);
        propMat.emissiveNode = pCol
          .mul(isAnimalCoat ? color(0xf3ead8) : color(0xeaf0f4))
          .mul(fresnel.mul(sunWrap).mul(isAnimalCoat ? 0.11 : 0.075));
      } else if (isAnimalEye) {
        propMat.envMapIntensity = 1.5;
      } else if (isFoliage) {
        const viewDir = cameraPosition.sub(positionWorld).normalize();
        const backDot = pow(max(clamp(dot(viewDir, sunDirNode.negate()), 0.0, 1.0), float(1e-4)), 2.6);
        propMat.emissiveNode = pCol.mul(color(0xedf0cc)).mul(backDot.mul(0.42).add(0.035));
      }
      return propMat;
    };

    const isLargeAnimal = child.name.includes('ANIMAL_Goat') || child.name.includes('ANIMAL_Donkey');
    if (
      isLargeAnimal ||
      (isM2CourtyardWide &&
        (child.name.includes('Pergola') ||
          child.name.includes('Canopy') ||
          child.name.includes('Workbench') ||
          child.name.includes('Tabun')))
    ) {
      child.castShadow = true;
      child.receiveShadow = true;
    } else if (isM2CourtyardWide && (child.name.includes('Shavings') || child.name.includes('ANIMAL_'))) {
      child.receiveShadow = true;
    }
    if (Array.isArray(child.material)) {
      child.material = child.material.map((m) => convertPropMat(m as THREE.MeshStandardMaterial));
    } else {
      child.material = convertPropMat(child.material as THREE.MeshStandardMaterial);
    }
  });

  scene.add(envGltf.scene);

  // Start embedded env animations (ANIMAL_Goat Goat_Idle, ANIMAL_Chicken_* Chicken_Peck)
  let envMixer: THREE.AnimationMixer | null = null;
  if (envGltf.animations && envGltf.animations.length > 0) {
    envMixer = new THREE.AnimationMixer(envGltf.scene);
    for (const clip of envGltf.animations) {
      envMixer.clipAction(clip).play();
    }
    envMixer.update(0.0);
  }

  // 6. Master Character(s) — NPC_Messenger (+ NPC_Listener when ?chars=m3)
  const npcMixers: THREE.AnimationMixer[] = [];
  const mountedNpcScenes: THREE.Object3D[] = [];

  function mountCharacter(
    gltf: { scene: THREE.Group; animations?: THREE.AnimationClip[] },
    spawnPos: THREE.Vector3,
    rotYDeg: number,
    morphDefaults: Record<string, number>,
  ): void {
    gltf.scene.position.copy(spawnPos);
    gltf.scene.rotation.y = THREE.MathUtils.degToRad(rotYDeg);

    if (gltf.animations && gltf.animations.length > 0) {
      const mixer = new THREE.AnimationMixer(gltf.scene);
      mixer.clipAction(gltf.animations[0]).play();
      mixer.update(0.0);
      npcMixers.push(mixer);
    }

    gltf.scene.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const geom = child.geometry as THREE.BufferGeometry;
      const triCount = geom.index ? geom.index.count / 3 : (geom.attributes.position?.count ?? 0) / 3;
      npcTriangles += triCount;

      // Count & initialize natural alert conversational facial expression on Rhubarb/ARKit shapekeys!
      if (child.morphTargetDictionary && child.morphTargetInfluences) {
        const dictKeys = Object.keys(child.morphTargetDictionary);
        if (child.name.includes('Head') && dictKeys.length > morphTargetsCount) {
          morphTargetsCount = dictKeys.length;
        }
        for (const [k, val] of Object.entries(morphDefaults)) {
          const idx = child.morphTargetDictionary?.[k];
          if (idx !== undefined && child.morphTargetInfluences) {
            child.morphTargetInfluences[idx] = val;
          }
        }
      }

      // Real-time local 1024x1024 sun shadow casting ONLY on outer silhouette meshes (keeps drawCalls <= 150 with 2 heroes!)
      const isOuterSilhouette =
        (child.name.includes('Head') && !child.name.includes('Headscarf') ? true : false) ||
        child.name.includes('Headscarf') ||
        child.name.includes('Limbs') ||
        child.name.includes('Tunic') ||
        child.name.includes('Coat');
      child.castShadow = isOuterSilhouette;
      child.receiveShadow = !child.name.includes('Cornea') && !child.name.includes('EyeOcclusion');

      const convertCharMat = (sMat: THREE.MeshStandardMaterial): THREE.Material => {
        const mName = sMat?.name ?? '';
        const uv0 = uv(0);
        const hasVCol = Boolean(geom.attributes.color);
        const hasColorTint = Boolean(
          sMat.color && (sMat.color.r < 0.99 || sMat.color.g < 0.99 || sMat.color.b < 0.99),
        );

        // 6a. Upper Eyelid Occlusion Card (eliminates "glowing doll eyes" by softly shadowing upper eyeball!)
        if (mName.includes('EyeOcclusion') || child.name.includes('EyeOcclusion')) {
          const occMat = new MeshBasicNodeMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          if (sMat.map) {
            const smp = texture(sMat.map, uv0);
            occMat.colorNode = smp.rgb;
            occMat.opacityNode = smp.a.mul(0.88);
          } else {
            occMat.colorNode = color(0x160e0a);
            occMat.opacityNode = float(0.55);
          }
          return occMat;
        }

        // 6b. Crystal-Clear Wet Glossy Cornea Shell (IOR 1.376 Fresnel sky catchlight over crisp dark-brown iris!)
        if (mName.includes('Cornea') || child.name.includes('Cornea')) {
          const corneaMat = new MeshPhysicalNodeMaterial({
            transparent: true,
            depthWrite: false,
            roughness: 0.01,
            metalness: 0.0,
            ior: 1.376,
            clearcoat: 1.0,
            clearcoatRoughness: 0.008,
          });
          const viewI = positionWorld.sub(cameraPosition).normalize();
          const reflDir = reflect(viewI, normalWorld);
          const catchlight = sampleLocalProbe(reflDir);
          const ndv = clamp(max(dot(viewI.negate(), normalWorld), 0.0), 0.0, 1.0);
          const corFres = clamp(pow(float(1.0).sub(ndv), 3.4).mul(0.55), 0.02, 0.48);
          corneaMat.colorNode = color(0x000000);
          corneaMat.emissiveNode = catchlight.mul(corFres.mul(0.45));
          corneaMat.opacityNode = float(0.05).add(corFres.mul(0.30));
          return corneaMat;
        }

        // 6c. Dark-Brown Levantine Iris + Sclera & Wet Lacrimal Caruncle
        if (mName.includes('EyeIris') || child.name.includes('Eyes')) {
          const irisMat = new MeshStandardNodeMaterial({
            roughness: 0.06,
            metalness: 0.0,
          });
          irisMat.colorNode = sMat.map ? texture(sMat.map, uv0).rgb : color(0x4a2f1d);
          return irisMat;
        }
        if (mName.includes('Caruncle') || child.name.includes('Caruncle')) {
          const carMat = new MeshStandardNodeMaterial({ roughness: 0.14, metalness: 0.0 });
          carMat.colorNode = color(0x7a342c);
          return carMat;
        }

        // 6d-0. Opaque Hair Cap (NPC_Listener scalp & sculpted tousled wave locks — matte espresso!)
        if (mName.includes('HairCap')) {
          const capMat = new MeshStandardNodeMaterial({
            roughness: 0.84,
            metalness: 0.0,
          });
          let capCol = sMat.map ? texture(sMat.map, uv0).rgb : color(sMat.color ?? 0x16100d);
          if (sMat.map && hasColorTint) {
            capCol = capCol.mul(color(sMat.color));
          }
          capMat.colorNode = capCol;
          if (sMat.normalMap) {
            capMat.normalNode = normalMap(texture(sMat.normalMap, uv0), vec2(0.55, 0.55));
          }
          return capMat;
        }

        // 6d. Feathered Alpha Hair / Beard / Eyebrow / Eyelash Cards & Hybrid Shells (+ cylindrical strand NormalMap!)
        if (mName.includes('Lashes') || mName.includes('Brows') || mName.includes('Hair') || mName.includes('Beard')) {
          const isHair = mName.includes('Hair') || mName.includes('Beard');
          const isBeard = mName.includes('Beard');
          const hairMat = new MeshStandardNodeMaterial({
            transparent: true,
            depthWrite: isHair && !isBeard,
            alphaTest: isBeard ? 0.08 : isHair ? 0.14 : 0.08,
            side: THREE.DoubleSide,
            roughness: isBeard ? 0.82 : isHair ? 0.79 : 0.76,
            metalness: 0.0,
          });
          if (sMat.map) {
            const sample = texture(sMat.map, uv0);
            let hCol = sample.rgb;
            if (hasColorTint) {
              hCol = hCol.mul(color(sMat.color));
            }
            hairMat.colorNode = hCol;
            hairMat.opacityNode = sample.a;
          } else {
            hairMat.colorNode = color(sMat.color ?? 0x1a130f);
          }
          if (sMat.normalMap) {
            hairMat.normalNode = normalMap(texture(sMat.normalMap, uv0), vec2(0.45, 0.45));
          }
          return hairMat;
        }

        // 6e. Deep Matte Oral Cavity & Sculpted Warm-Ivory Teeth + Coral Gums + Matte Tongue
        if (mName.includes('OralCavity') || child.name.includes('OralCavity')) {
          const cavMat = new MeshStandardNodeMaterial({ roughness: 0.94, metalness: 0.0, side: THREE.FrontSide });
          cavMat.colorNode = color(0x160707);
          return cavMat;
        }
        if (mName.includes('Teeth') || child.name.includes('Teeth')) {
          const teethMat = new MeshStandardNodeMaterial({ roughness: 0.22, metalness: 0.0 });
          let tCol = sMat.map ? texture(sMat.map, uv0).rgb : color(0xd8cbb8);
          if (hasVCol) {
            const vc = attribute('color', 'vec3');
            tCol = mix(tCol, color(0x6e2f29), clamp(vc.x, 0.0, 1.0));
            tCol = tCol.mul(clamp(vc.z.mul(0.62), 0.12, 0.65));
          } else {
            // human_teeth_gums_512.png already bakes realistic front-to-back oral depth shading & warm ivory!
            tCol = tCol.mul(0.86);
          }
          teethMat.colorNode = tCol;
          if (sMat.roughnessMap) {
            teethMat.roughnessNode = clamp(texture(sMat.roughnessMap, uv0).g, 0.16, 0.80);
          }
          return teethMat;
        }

        // 6f. Dedicated 2K 1:1 Master Head Skin & Exposed Hands/Feet (CC0 Pores, 3-Zone Skin, Baked Head AO + Subtle SSS Wrap!)
        if (mName.includes('Skin')) {
          const isHead = mName.includes('Head');
          const skinMat = new MeshPhysicalNodeMaterial({
            roughness: 0.50,
            metalness: 0.0,
            ior: 1.4,
            sheen: 0.10,
            sheenRoughness: 0.72,
          });
          let skinAlb = sMat.map ? texture(sMat.map, uv0).rgb : color(0xb28060);
          if (sMat.map && hasColorTint) {
            skinAlb = skinAlb.mul(color(sMat.color));
          }
          if (sMat.aoMap) {
            const aoVal = texture(sMat.aoMap, uv0).r;
            skinMat.aoNode = mix(float(0.38), float(1.0), aoVal);
            // Rich crevice occlusion around nostrils, eye sockets, ear & under headscarf rim without crushing chin/jaw black!
            skinAlb = skinAlb.mul(mix(float(0.72), float(1.0), aoVal));
            aoMaterialsWired++;
          }
          // Subtle warm dermal subsurface scattering along the direct sunlight terminator (Bibel §8)
          const ndl = dot(transformedNormalWorld, sunDirNode);
          const terminatorBand = exp(ndl.sub(0.06).mul(ndl.sub(0.06)).negate().mul(14.0));
          const sssWarmth = color(0xd46040).mul(terminatorBand.mul(isHead ? 0.070 : 0.045));
          skinMat.colorNode = skinAlb.add(sssWarmth);
          // Warm limestone bounce fill inside deep shadows (prevents crushed pure-black shadow pockets on jaw/nostrils)
          skinMat.emissiveNode = skinAlb.mul(0.065);
          if (sMat.roughnessMap) {
            // Allow glossy natural keratin fingernails/toenails (0.26) on Limbs while keeping face skin 0.36..0.84!
            skinMat.roughnessNode = clamp(texture(sMat.roughnessMap, uv0).g, isHead ? 0.36 : 0.24, 0.84);
          }
          if (sMat.normalMap) {
            // Blend sampled tangent normal safely toward neutral (0.5, 0.5, 1.0) so steep nose-bridge/UV-seam
            // gradients never flip behind the geometric surface while preserving crisp pores & anatomical limb muscles/tendons!
            const rawN = texture(sMat.normalMap, uv0).rgb;
            const safeN = mix(vec3(0.5, 0.5, 1.0), clamp(rawN, vec3(0.15, 0.15, 0.65), vec3(0.85, 0.85, 1.0)), float(isHead ? 0.75 : 0.90));
            const nScale = isHead ? 0.68 : 0.88;
            skinMat.normalNode = normalMap(safeN, vec2(nScale, nScale));
          }
          return skinMat;
        }

        // 6g. Coarse Woven Linen Headscarf, Inner Cap, Tunic, Dusty Wool Coat, Belt & Leather Sandals (+ glTF Multiply Tint + Vertex Color Fold-AO/Dust!)
        const isSharedCloth = mName.includes('SharedJudeanCloth');
        const isFabric =
          isSharedCloth ||
          mName.includes('Headscarf') ||
          mName.includes('InnerCap') ||
          mName.includes('Tunic') ||
          mName.includes('Coat') ||
          mName.includes('Belt');
        const isCoat = mName.includes('Coat');
        const isBelt = mName.includes('Belt');
        const clothMat = new MeshPhysicalNodeMaterial({
          roughness: sMat.roughness ?? 0.88,
          metalness: 0.0,
          sheen: isFabric ? 0.24 : 0.0,
          sheenRoughness: 0.82,
          side: isSharedCloth || mName.includes('Headscarf') || isCoat ? THREE.DoubleSide : THREE.FrontSide,
        });
        let cCol = sMat.map ? texture(sMat.map, uv0).rgb : color(sMat.color ?? 0xa8a093);
        if (sMat.map && hasColorTint) {
          cCol = cCol.mul(color(sMat.color));
        }
        if (hasVCol && isSharedCloth) {
          cCol = cCol.mul(attribute('color', 'vec3'));
        }
        if (sMat.aoMap) {
          const aoVal = texture(sMat.aoMap, uv0).r;
          // Coat solidify shares UV0 between outer/inner faces -> lift AO floor smoothly so dusty wool stays warm-taupe matching Cycles!
          const liftedAo = isCoat ? mix(float(0.62), float(1.0), aoVal) : mix(float(0.45), float(1.0), aoVal);
          clothMat.aoNode = liftedAo;
          if (!isCoat) {
            cCol = cCol.mul(mix(float(0.68), float(1.0), aoVal));
          }
          aoMaterialsWired++;
        }
        clothMat.colorNode = cCol;
        if (sMat.roughnessMap) clothMat.roughnessNode = texture(sMat.roughnessMap, uv0).g;
        if (sMat.normalMap) {
          const nStr = isBelt ? 0.55 : isCoat ? 1.05 : 1.12;
          clothMat.normalNode = normalMap(texture(sMat.normalMap, uv0), vec2(nStr, nStr));
        }
        return clothMat;
      };

      if (Array.isArray(child.material)) {
        child.material = child.material.map((m) => convertCharMat(m as THREE.MeshStandardMaterial));
      } else {
        child.material = convertCharMat(child.material as THREE.MeshStandardMaterial);
      }
    });

    scene.add(gltf.scene);
    mountedNpcScenes.push(gltf.scene);
  }

  if (npcGltf) {
    const pMsg = charsMode === 'm3_all' ? envGltf.scene.getObjectByName('POI_Messenger') : null;
    if (pMsg) {
      const wp = new THREE.Vector3();
      pMsg.getWorldPosition(wp);
      const eul = new THREE.Euler().setFromQuaternion(pMsg.quaternion, 'YXZ');
      mountCharacter(npcGltf, wp, THREE.MathUtils.radToDeg(eul.y), { browInnerUp: 0.14, mouthSmile: 0.06, jawOpen: 0.05 });
    } else {
      mountCharacter(
        npcGltf,
        charsMode === 'm3' ? new THREE.Vector3(0.18, 0.0, 1.18) : npcSpawnVec,
        charsMode === 'm3' ? -26.0 : (lighting.messengerRotYDeg ?? -24.0),
        { browInnerUp: 0.14, mouthSmile: 0.06, jawOpen: 0.05 },
      );
    }
  }
  if (listenerGltf) {
    const pLst = charsMode === 'm3_all' ? envGltf.scene.getObjectByName('POI_Listener') : null;
    if (pLst) {
      const wp = new THREE.Vector3();
      pLst.getWorldPosition(wp);
      const eul = new THREE.Euler().setFromQuaternion(pLst.quaternion, 'YXZ');
      mountCharacter(listenerGltf, wp, THREE.MathUtils.radToDeg(eul.y), { browDown: 0.14, jawOpen: 0.02 });
    } else {
      mountCharacter(
        listenerGltf,
        new THREE.Vector3(-0.56, 0.0, 1.50),
        30.0,
        { browDown: 0.14, jawOpen: 0.02 },
      );
    }
  }

  // Mount all 8 secondary NPCs at their exact 3/4 courtyard-open POIs when ?chars=m3_all
  if (charsMode === 'm3_all') {
    const useLod2Far = initialTier !== 'high';
    const secondarySpecs: Array<{ poi: string; url: string; castLocalShadow: boolean }> = [
      { poi: 'POI_Well_1', url: `/scenes/hof-am-brunnen/chars/${useLod2Far ? 'well_1_lod1.glb' : 'well_1.glb'}`, castLocalShadow: false },
      { poi: 'POI_Well_2', url: `/scenes/hof-am-brunnen/chars/${useLod2Far ? 'well_2_lod1.glb' : 'well_2.glb'}`, castLocalShadow: false },
      { poi: 'POI_Well_3', url: `/scenes/hof-am-brunnen/chars/${useLod2Far ? 'well_3_lod2.glb' : 'well_3_lod1.glb'}`, castLocalShadow: false },
      { poi: 'POI_Carpenter', url: `/scenes/hof-am-brunnen/chars/${useLod2Far ? 'carpenter_lod1.glb' : 'carpenter.glb'}`, castLocalShadow: false },
      { poi: 'POI_Grain', url: `/scenes/hof-am-brunnen/chars/${useLod2Far ? 'grain_lod1.glb' : 'grain.glb'}`, castLocalShadow: false },
      { poi: 'POI_Passerby_1', url: `/shared/characters/${useLod2Far ? 'passerby_1_lod2.glb' : 'passerby_1_lod1.glb'}`, castLocalShadow: false },
      { poi: 'POI_Passerby_2', url: `/shared/characters/${useLod2Far ? 'passerby_2_lod2.glb' : 'passerby_2_lod1.glb'}`, castLocalShadow: false },
      { poi: 'POI_Passerby_3', url: `/shared/characters/${useLod2Far ? 'passerby_3_lod2.glb' : 'passerby_3_lod1.glb'}`, castLocalShadow: false },
    ];
    const secGltfs = await Promise.all(secondarySpecs.map((s) => gltfLoader.loadAsync(s.url)));
    secGltfs.forEach((gltf, idx) => {
      const spec = secondarySpecs[idx];
      const poiObj = envGltf.scene.getObjectByName(spec.poi);
      const wp = new THREE.Vector3();
      let rotDeg = 0;
      if (poiObj) {
        poiObj.getWorldPosition(wp);
        const eul = new THREE.Euler().setFromQuaternion(poiObj.quaternion, 'YXZ');
        rotDeg = THREE.MathUtils.radToDeg(eul.y);
      }
      mountCharacter(gltf, wp, rotDeg, { mouthSmile: 0.05 });
      if (!spec.castLocalShadow) {
        gltf.scene.traverse((c) => {
          if (c instanceof THREE.Mesh) c.castShadow = false;
        });
      }
    });
  }

  // Verify 100% NodeMaterial compliance on all visible meshes (zero GLSL ShaderMaterial anywhere in scene!)
  let nodeMaterialsOnly = true;
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.visible) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m instanceof THREE.ShaderMaterial || !('isNodeMaterial' in m)) {
          nodeMaterialsOnly = false;
        }
      }
    }
  });

  // 7. Camera View Management (1.62m Eye-Height Courtyard View vs Hero Head Close-up < 1.0m + Drag Look)
  let currentView: 'courtyard' | 'closeup' = initialView;
  let yawOffset = 0;
  let pitchOffset = 0;
  const baseQuat = new THREE.Quaternion();

  const m3Cameras: Record<string, CameraPreset> = {
    m3_trough_duo: {
      position: [-0.26, 1.58, 4.45],
      target: [-0.14, 1.04, 1.25],
      fovVerticalDeg: 60,
      eyeHeight: 1.62,
    },
    m3_closeup_messenger: {
      position: [-0.18, 1.56, 2.18],
      target: [0.16, 1.48, 1.18],
      fovVerticalDeg: 43,
      eyeHeight: 1.62,
    },
    m3_closeup_listener: {
      position: [-0.16, 1.62, 2.50],
      target: [-0.55, 1.58, 1.50],
      fovVerticalDeg: 43,
      eyeHeight: 1.62,
    },
    m3_courtyard_all: {
      position: [-0.28, 1.72, 5.45],
      target: [0.05, 1.05, -4.2],
      fovVerticalDeg: 64,
      eyeHeight: 1.62,
    },
    m3_well_group: {
      position: [-0.25, 1.62, -1.65],
      target: [-0.15, 1.15, -5.85],
      fovVerticalDeg: 58,
      eyeHeight: 1.62,
    },
    m3_carpenter_grain: {
      position: [1.45, 1.56, -4.65],
      target: [3.95, 1.15, -6.45],
      fovVerticalDeg: 58,
      eyeHeight: 1.62,
    },
    m3_grain_close: {
      position: [-0.55, 1.58, 0.72],
      target: [-2.52, 1.05, -1.18],
      fovVerticalDeg: 56,
      eyeHeight: 1.62,
    },
    m3_aliyah_window: {
      position: [0.48, 4.67, 7.80],
      target: [0.0, 1.10, -3.50],
      fovVerticalDeg: 64,
      eyeHeight: 1.62,
    },
  };

  function applyViewPreset(viewMode: 'courtyard' | 'closeup'): void {
    currentView = viewMode;
    yawOffset = 0;
    pitchOffset = 0;

    const posQ = params.get('pos');
    const tgtQ = params.get('tgt');
    const fovQ = params.get('fov');
    if (posQ && tgtQ) {
      const pVals = posQ.split(',').map(Number);
      const tVals = tgtQ.split(',').map(Number);
      if (pVals.length === 3 && tVals.length === 3 && pVals.every(Number.isFinite) && tVals.every(Number.isFinite)) {
        camera.fov = fovQ && Number.isFinite(Number(fovQ)) ? Number(fovQ) : 45;
        camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
        camera.position.set(pVals[0], pVals[1], pVals[2]);
        camera.lookAt(tVals[0], tVals[1], tVals[2]);
        camera.updateProjectionMatrix();
        baseQuat.copy(camera.quaternion);
        for (const s of mountedNpcScenes) {
          s.visible = viewMode === 'closeup' || !hideNpcInCourtyard;
        }
        return;
      }
    }
    const preset =
      isM3Mode && camParam && m3Cameras[camParam]
        ? m3Cameras[camParam]
        : isM3Mode && !camParam
          ? (charsMode === 'm3_all' ? m3Cameras.m3_courtyard_all : m3Cameras.m3_trough_duo)
          : camParam && lighting.cameras && lighting.cameras[camParam]
            ? lighting.cameras[camParam]
            : viewMode === 'closeup' && lighting.headCloseupCamera
              ? lighting.headCloseupCamera
              : lighting.camera;
    camera.fov = preset.fovVerticalDeg;
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.position.set(...preset.position);
    camera.lookAt(...preset.target);
    camera.updateProjectionMatrix();
    baseQuat.copy(camera.quaternion);

    for (const s of mountedNpcScenes) {
      s.visible = viewMode === 'closeup' || !hideNpcInCourtyard;
    }

    document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewMode);
    });
  }

  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.dataset.view as 'courtyard' | 'closeup';
      applyViewPreset(v);
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-tier]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tier === initialTier);
    btn.addEventListener('click', () => {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('tier', btn.dataset.tier || 'high');
      nextUrl.searchParams.set('view', currentView);
      window.location.href = nextUrl.toString();
    });
  });

  window.__setSpikeView = applyViewPreset;
  applyViewPreset(initialView);

  // Subtle drag-to-look interaction
  let dragging = false;
  let prevX = 0;
  let prevY = 0;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    prevX = e.clientX;
    prevY = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    prevX = e.clientX;
    prevY = e.clientY;
    yawOffset -= dx * 0.003;
    pitchOffset = Math.max(-0.6, Math.min(0.6, pitchOffset - dy * 0.003));
    const euler = new THREE.Euler().setFromQuaternion(baseQuat, 'YXZ');
    euler.y += yawOffset;
    euler.x = Math.max(-1.2, Math.min(1.2, euler.x + pitchOffset));
    camera.quaternion.setFromEuler(euler);
  });
  window.addEventListener('pointerup', () => {
    dragging = false;
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  // 8. Live Story-Cam Recording Proof: 720x1280 2D Compositing Canvas + captureStream() + MediaRecorder!
  function copyFrameToCompositingCanvas(): void {
    const srcW = canvas.width;
    const srcH = canvas.height;
    if (srcW === 0 || srcH === 0) return;

    const targetAspect = 720 / 1280;
    const srcAspect = srcW / srcH;
    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;

    if (srcAspect > targetAspect) {
      sw = Math.round(srcH * targetAspect);
      sx = Math.round((srcW - sw) * 0.5);
    } else {
      sh = Math.round(srcW / targetAspect);
      sy = Math.round((srcH - sh) * 0.5);
    }

    ctx2d!.drawImage(canvas, sx, sy, sw, sh, 0, 0, 720, 1280);
    ctx2d!.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx2d!.fillRect(24, 24, 305, 42);
    ctx2d!.fillStyle = '#fffaf0';
    ctx2d!.font = '600 18px system-ui, sans-serif';
    ctx2d!.fillText('Jerusalem · Hof am Brunnen · 08:14', 38, 51);
  }

  const captureStream = compCanvas.captureStream(30);
  const videoTracks = captureStream.getVideoTracks();
  const captureStreamActive = videoTracks.length > 0 && videoTracks[0].readyState === 'live';

  const mimeCandidates = [
    'video/webm;codecs=vp8',
    'video/mp4;codecs=avc1.42E01E',
    'video/webm',
    'video/mp4',
    'video/webm;codecs=vp9',
  ].filter((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m));
  let mimeIdx = 0;
  let supportedMime = mimeCandidates[0] ?? '';

  let recordedBytes = 0;
  let recorderDone = mimeCandidates.length === 0;
  let recorderStartedAt = 0;
  let activeRecorder: MediaRecorder | null = null;

  function startRecorderProbe(): void {
    if (mimeIdx >= mimeCandidates.length) {
      recorderDone = true;
      return;
    }
    const mime = mimeCandidates[mimeIdx];
    supportedMime = mime;
    metrics.mediaRecorderSupportedMime = mime;
    recorderStartedAt = performance.now();
    try {
      const rec = new MediaRecorder(captureStream, { mimeType: mime, videoBitsPerSecond: 2_500_000 });
      activeRecorder = rec;
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedBytes += ev.data.size;
          metrics.mediaRecorderBytes = recordedBytes;
        }
      };
      rec.onstop = () => {
        metrics.mediaRecorderBytes = recordedBytes;
        activeRecorder = null;
        if (recordedBytes > 0) {
          recorderDone = true;
        } else {
          // Try next codec candidate if this codec yielded 0 bytes (e.g. headless encoder quirk)
          mimeIdx++;
          startRecorderProbe();
        }
      };
      rec.onerror = () => {
        activeRecorder = null;
        mimeIdx++;
        startRecorderProbe();
      };
      rec.start(100);
    } catch {
      activeRecorder = null;
      mimeIdx++;
      startRecorderProbe();
    }
  }

  const metrics: SpikeMetrics = {
    ready: false,
    backend: backendName,
    tier: initialTier,
    view: currentView,
    triangles: Math.round(envTriangles + (npcGltf && npcGltf.scene.visible ? npcTriangles : 0)),
    drawCalls: 0,
    envTriangles: Math.round(envTriangles),
    npcTriangles: Math.round(npcTriangles),
    reflectionProbeActive: true,
    localShadowFrustumSize: 1024,
    aoMaterialsWired,
    morphTargetsCount,
    canvasCopyNonEmpty: false,
    samplePixelLuma: 0,
    samplePixelSpread: 0,
    captureStreamActive,
    captureStreamTracks: videoTracks.length,
    mediaRecorderSupportedMime: supportedMime,
    mediaRecorderBytes: 0,
    nodeMaterialsOnly,
  };
  window.__spikeMetrics = metrics;

  let frameCounter = 0;
  let lastNow = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.0, (now - lastNow) / 1000));
    lastNow = now;
    if (envMixer) {
      envMixer.update(dt);
    }
    for (const mixer of npcMixers) {
      // Gentle living breathing idle loop
      mixer.update(dt * 0.65);
    }

    renderer.render(scene, camera);

    // M0.5 Fix: Read TRUE per-frame draw calls from WebGPURenderer (renderer.info.render.drawCalls, NOT render-pass .calls!)
    const renderInfo = renderer.info.render as { drawCalls?: number; calls: number; triangles: number };
    const frameDrawCalls =
      typeof renderInfo.drawCalls === 'number' && renderInfo.drawCalls > 0
        ? renderInfo.drawCalls
        : Math.max(1, renderInfo.calls);

    // Synchronously copy freshly rendered WebGPU/WebGL2 swapchain image onto 720x1280 2D canvas!
    copyFrameToCompositingCanvas();
    const vt0 = videoTracks[0] as unknown as { requestFrame?: () => void } | undefined;
    vt0?.requestFrame?.();

    frameCounter++;

    // M0.5 Fix: Guaranteed MediaRecorder flush (> 0 bytes) with automatic codec fallback BEFORE marking ready = true!
    if (frameCounter === 3 && !recorderDone && !activeRecorder) {
      startRecorderProbe();
    }

    if (activeRecorder && activeRecorder.state === 'recording') {
      const elapsed = performance.now() - recorderStartedAt;
      if ((recordedBytes > 0 && elapsed >= 380) || elapsed >= 950) {
        try {
          activeRecorder.requestData();
          activeRecorder.stop();
        } catch {
          activeRecorder = null;
          mimeIdx++;
          startRecorderProbe();
        }
      }
    }

    if (frameCounter === 4 || frameCounter % 6 === 0) {
      const lumas: number[] = [];
      for (const py of [280, 640, 1020]) {
        for (const px of [180, 360, 540]) {
          const d = ctx2d!.getImageData(px, py, 1, 1).data;
          lumas.push(0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]);
        }
      }
      const meanLuma = lumas.reduce((a, b) => a + b, 0) / lumas.length;
      const spread = Math.max(...lumas) - Math.min(...lumas);

      metrics.view = currentView;
      metrics.triangles = Math.round(envTriangles + (npcGltf && npcGltf.scene.visible ? npcTriangles : 0));
      metrics.drawCalls = frameDrawCalls;
      metrics.samplePixelLuma = Number(meanLuma.toFixed(1));
      metrics.samplePixelSpread = Number(spread.toFixed(1));
      metrics.canvasCopyNonEmpty = meanLuma > 8 && spread > 5;
      metrics.mediaRecorderBytes = recordedBytes;

      if (frameCounter >= 18 && recorderDone && (!supportedMime || recordedBytes > 0)) {
        metrics.ready = true;
      }

      metricsEl.textContent = [
        `Backend: ${metrics.backend} | NodeMaterial: ${metrics.nodeMaterialsOnly ? 'JA' : 'FEHLER'}`,
        `Tier: ${metrics.tier.toUpperCase()} | Tris: ${metrics.triangles.toLocaleString('de-DE')} | DrawCalls: ${metrics.drawCalls}`,
        `Probe: ${metrics.reflectionProbeActive ? 'AKTIV' : 'AUS'} | Shadow: ${metrics.localShadowFrustumSize}px | AO-Mats: ${metrics.aoMaterialsWired}`,
        `720×1280 Copy: ${metrics.canvasCopyNonEmpty ? 'OK' : 'PRÜFE'} (Luma Ø ${metrics.samplePixelLuma})`,
        `captureStream: ${metrics.captureStreamActive ? 'LIVE' : 'AUS'} | Rec: ${(metrics.mediaRecorderBytes / 1024).toFixed(1)} KB`,
      ].join('\n');
    }
  });
}

main().catch((err) => {
  console.error(err);
  const el = document.getElementById('metrics');
  if (el) el.textContent = `Fehler: ${err instanceof Error ? err.message : String(err)}`;
});
