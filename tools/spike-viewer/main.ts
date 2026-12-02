import * as THREE from 'three';
import {
  WebGPURenderer,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  MeshPhysicalNodeMaterial,
} from 'three/webgpu';
import {
  attribute,
  clamp,
  color,
  dot,
  exp,
  float,
  length,
  lights,
  luminance,
  mix,
  mx_noise_float,
  normalMap,
  normalWorld,
  positionWorld,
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
  atlases: Record<string, string[]>;
  sun: {
    positionDirection: [number, number, number];
    intensity: number;
    color: string;
  };
  lightProbeSH: number[][];
  camera: CameraPreset;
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
const showBustInCourtyard = params.get('showBustInCourtyard') === '1';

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

  // 1. Initialize Three.js WebGPURenderer (automatic WebGL2 fallback when WebGPU is unavailable)
  const renderer = new WebGPURenderer({
    canvas,
    antialias: true,
    forceWebGL,
  });
  await renderer.init();

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, initialTier === 'low' ? 1.0 : initialTier === 'medium' ? 1.5 : 2.0));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const backendName =
    (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend === true ? 'WebGPU' : 'WebGL2-Fallback';

  // 2. Load calibrated scene lighting manifest
  const manifestRes = await fetch('/scenes/hof-am-brunnen/spike/lighting.json');
  if (!manifestRes.ok) throw new Error(`Failed to load lighting.json (${manifestRes.status})`);
  const lighting = (await manifestRes.json()) as LightingManifest;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    lighting.camera.fovVerticalDeg,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.05,
    120,
  );

  // 3. Build TSL Clear Spring Sky Dome (matching clamped qwantani_morning_puresky_2k, no fog, no god rays)
  const sunDirVec = new THREE.Vector3(...lighting.sun.positionDirection).normalize();
  const sunDirNode = vec3(sunDirVec.x, sunDirVec.y, sunDirVec.z);

  const skyGeo = new THREE.SphereGeometry(65, 32, 20);
  const skyMat = new MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
  const viewDir = positionWorld.normalize();
  const skyElev = clamp(viewDir.y, 0.0, 1.0);
  const horizonCol = color(0xdde5ec);
  const zenithCol = color(0x6d93ba);
  const baseSky = mix(horizonCol, zenithCol, skyElev.pow(0.58));
  const sunHalo = clamp(dot(viewDir, sunDirNode), 0.0, 1.0).pow(24.0).mul(0.35);
  skyMat.colorNode = baseSky.add(color(0xfff8eb).mul(sunHalo));
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.name = 'ENV_SkyDome';
  scene.add(skyMesh);

  // 4. Real-time Sun + L2 Spherical Harmonics LightProbe (for NPC_Messenger Bust & dynamic Props!)
  const sunLight = new THREE.DirectionalLight(new THREE.Color(lighting.sun.color), lighting.sun.intensity * 0.72);
  sunLight.position.copy(sunDirVec).multiplyScalar(15);
  scene.add(sunLight);

  const lightProbe = new THREE.LightProbe();
  for (let i = 0; i < 9 && i < lighting.lightProbeSH.length; i++) {
    const [r, g, b] = lighting.lightProbeSH[i];
    lightProbe.sh.coefficients[i].set(r, g, b);
  }
  lightProbe.intensity = 0.88;
  scene.add(lightProbe);

  // 5. Setup KTX2 + Meshopt + GLTF Loaders
  const ktx2Loader = new KTX2Loader();
  ktx2Loader.setTranscoderPath('/basis/');
  ktx2Loader.detectSupport(renderer);

  const gltfLoader = new GLTFLoader();
  gltfLoader.setKTX2Loader(ktx2Loader);
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);

  const tierCfg = TIER_PATHS[initialTier];
  const lmBase = `/scenes/hof-am-brunnen/spike/lightmaps/${tierCfg.lmDir}`;

  const [lmGroundTrough, lmFacade, envGltf, npcGltf] = await Promise.all([
    ktx2Loader.loadAsync(`${lmBase}/lm_ground_trough.ktx2`),
    ktx2Loader.loadAsync(`${lmBase}/lm_facade.ktx2`),
    gltfLoader.loadAsync(`/scenes/hof-am-brunnen/spike/env_${tierCfg.suffix}.glb`),
    gltfLoader.loadAsync(`/scenes/hof-am-brunnen/spike/messenger_bust_${tierCfg.suffix}.glb`),
  ]);

  for (const lmTex of [lmGroundTrough, lmFacade]) {
    lmTex.colorSpace = THREE.SRGBColorSpace;
    lmTex.flipY = false; // KTX2 from Blender UV1 matches glTF UV convention when flipY=false? Wait: let's verify UV V-direction!
    lmTex.needsUpdate = true;
  }

  // Map mesh/object names to their lightmap atlas
  const objectToAtlas = new Map<string, THREE.Texture>();
  for (const objName of lighting.atlases.lm_ground_trough ?? []) {
    objectToAtlas.set(objName, lmGroundTrough);
  }
  for (const objName of lighting.atlases.lm_facade ?? []) {
    objectToAtlas.set(objName, lmFacade);
  }

  // Helper: convert every loaded glTF material strictly into TSL NodeMaterial!
  const lmScaleNode = float(lighting.lightmapScale);
  const noLightsNode = lights([]);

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

  // Trough ripple center in Three.js Y-up world space:
  // Blender trough origin (0.82, -1.05, -0.02), local (-0.18, -0.15, 0.465) at yaw -5 deg -> Blender (0.628, -1.184, 0.445) -> Three (0.628, 0.445, 1.184)
  const rippleCenterXZ = vec2(0.628, 1.184);

  envGltf.scene.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const geom = child.geometry as THREE.BufferGeometry;
    const triCount = geom.index ? geom.index.count / 3 : (geom.attributes.position?.count ?? 0) / 3;
    envTriangles += triCount;

    const srcMat = child.material as THREE.MeshStandardMaterial;
    const matName = srcMat?.name ?? '';
    const hasVertexColor = Boolean(geom.attributes.color);
    const hasUV1 = Boolean(geom.attributes.uv1);
    const atlasTex = resolveEnvAtlas(child);

    // Water surface & pouring water stream -> Pure TSL Physical Water NodeMaterial!
    if (matName.includes('Water') || child.name.includes('WaterSurface') || child.name.includes('WaterStream')) {
      const waterMat = new MeshStandardNodeMaterial({
        roughness: 0.03,
        metalness: 0.05,
      });
      const distRipple = length(positionWorld.xz.sub(rippleCenterXZ));
      const ringWave = sin(distRipple.mul(56.0).sub(time.mul(4.5))).mul(exp(distRipple.negate().mul(3.0)));
      const microWave = mx_noise_float(positionWorld.mul(9.5).add(vec3(time.mul(0.35), 0.0, time.mul(-0.25)))).sub(0.5);
      const waveNx = ringWave.mul(0.065).add(microWave.mul(0.025));
      const waveNz = microWave.mul(0.025);
      waterMat.normalNode = vec3(waveNx, float(1.0), waveNz).normalize();

      // Deep slate-green trough water absorption + bright sky/limestone reflection tint
      const deepWater = color(0x0b1716);
      const skyReflect = color(0x5f757c);
      const rippleHighlight = clamp(ringWave, 0.0, 1.0).mul(0.08);
      waterMat.colorNode = mix(deepWater, skyReflect, float(0.24)).add(color(0xd8e4ea).mul(rippleHighlight));
      waterMat.roughnessNode = float(0.032);
      child.material = waterMat;
      return;
    }

    // Static ENV_* architecture & ground with Cycles Lightmap on uv(1) + TSL Weathering & Normal Relief!
    if (atlasTex && hasUV1) {
      const envNodeMat = new MeshStandardNodeMaterial({
        roughness: 0.9,
        metalness: 0.0,
      });
      // Disable real-time scene lights on static lightmapped geometry (Bibel §7: zero real-time shadow/light cost on ENV!)
      envNodeMat.lightsNode = noLightsNode;

      const uv0 = uv(0);
      // Blender's glTF 2.0 exporter already flips TEXCOORD_1.y (1 - v) to match top-left image origin!
      const uv1 = uv(1);

      let baseCol = srcMat.map ? texture(srcMat.map, uv0).rgb : color(srcMat.color ?? 0xc4bcae);

      // World-space macro anti-tiling + Vertex Color weathering (Col.r=tone, Col.g=Mauerfuß dirt/wetness, Col.b=Kantenabnutzung)
      const macroNoise = mx_noise_float(positionWorld.mul(0.85));
      const vCol = hasVertexColor ? attribute('color', 'vec3') : vec3(0.5, 0.0, 0.4);
      const varFactor = clamp(macroNoise.add(vCol.x).mul(0.5), 0.0, 1.0);
      baseCol = baseCol.mul(mix(float(0.87), float(1.13), varFactor));

      const isEarth = matName.includes('Earth') || child.name.includes('Ground');
      const isTimber = matName.includes('Timber');
      const wearStrength = isEarth ? 0.03 : 0.16;
      const wearCol = isTimber ? color(0x6b6154) : color(0xbab2a4);
      baseCol = mix(baseCol, wearCol, clamp(vCol.z.mul(wearStrength), 0.0, 0.35));

      const dirtCol = color(0x3b342c);
      baseCol = mix(baseCol, dirtCol, clamp(vCol.y.mul(0.42), 0.0, 0.65));

      if (srcMat.normalMap) {
        envNodeMat.normalNode = normalMap(texture(srcMat.normalMap, uv0), vec2(1.1, 1.1));
      }

      // Sample Cycles combined Direct + Indirect + AO Irradiance on uv(1)
      const lmIrr = texture(atlasTex, uv1).rgb.mul(lmScaleNode);

      // Reconstruct millimeter-scale normal-map relief in sunlit regions while conserving 100% baked energy!
      const nDotLDetail = clamp(dot(transformedNormalWorld, sunDirNode), 0.12, 1.35);
      const nDotLGeom = clamp(dot(normalWorld, sunDirNode), 0.24, 1.05);
      const sunPresence = smoothstep(float(0.55), float(1.55), luminance(lmIrr));
      const detailRatio = mix(float(1.0), clamp(nDotLDetail.div(nDotLGeom), 0.68, 1.34), sunPresence.mul(0.72));

      envNodeMat.colorNode = color(0x000000);
      envNodeMat.emissiveNode = baseCol.mul(lmIrr).mul(detailRatio);
      child.material = envNodeMat;
      return;
    }

    // Dynamic / Foreground PROPS (SpilledPitcher, Baskets, Grass, Spout) -> TSL MeshStandardNodeMaterial lit by Sun + LightProbe!
    const propMat = new MeshStandardNodeMaterial({
      roughness: srcMat.roughness ?? 0.82,
      metalness: srcMat.metalness ?? 0.0,
    });
    const uv0 = uv(0);
    let pCol = srcMat.map ? texture(srcMat.map, uv0).rgb : color(srcMat.color ?? 0x9b745a);
    if (hasVertexColor) {
      const vc = attribute('color', 'vec3');
      // Interior cavity darkening on baskets & clay pitcher (Col.b < 0.3) + base dust/wetness (Col.g)
      const cavityAO = mix(float(0.28), float(1.0), smoothstep(float(0.1), float(0.65), vc.z));
      pCol = pCol.mul(cavityAO);
      pCol = mix(pCol, color(0x2b221b), clamp(vc.y.mul(0.32), 0.0, 0.5));
      if (matName.includes('Terracotta')) {
        const baseR = srcMat.roughnessMap ? texture(srcMat.roughnessMap, uv0).g : float(0.78);
        propMat.roughnessNode = clamp(baseR.sub(vc.y.mul(0.38)), 0.22, 0.92);
      }
    } else if (srcMat.roughnessMap) {
      propMat.roughnessNode = texture(srcMat.roughnessMap, uv0).g;
    }
    propMat.colorNode = pCol;
    if (srcMat.normalMap) {
      propMat.normalNode = normalMap(texture(srcMat.normalMap, uv0), vec2(0.85, 0.85));
    }
    child.material = propMat;
  });

  scene.add(envGltf.scene);

  // 6. Convert NPC_Messenger Bust to Hero TSL NodeMaterials (Skin SSS-tint wrap, Wet Cornea, Alpha Hair Cards)
  npcGltf.scene.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const geom = child.geometry as THREE.BufferGeometry;
    const triCount = geom.index ? geom.index.count / 3 : (geom.attributes.position?.count ?? 0) / 3;
    npcTriangles += triCount;

    const convertCharMat = (sMat: THREE.MeshStandardMaterial): THREE.Material => {
      const mName = sMat?.name ?? '';
      const uv0 = uv(0);

      // Outer Wet Glossy Cornea Shell!
      if (mName.includes('Cornea')) {
        const corneaMat = new MeshPhysicalNodeMaterial({
          transparent: true,
          depthWrite: false,
          roughness: 0.01,
          metalness: 0.0,
          ior: 1.376,
          clearcoat: 1.0,
          clearcoatRoughness: 0.008,
        });
        // Black base color avoids any milky diffuse veil over the dark pupil while clearcoat/specular gives crisp wet catchlights!
        corneaMat.colorNode = color(0x000000);
        corneaMat.opacityNode = float(0.05);
        return corneaMat;
      }

      // Inner Iris + Sclera
      if (mName.includes('EyeIris') || mName.includes('Eye')) {
        const irisMat = new MeshStandardNodeMaterial({
          roughness: 0.08,
          metalness: 0.0,
        });
        const eyeCol = sMat.map ? texture(sMat.map, uv0).rgb : color(0x523624);
        irisMat.colorNode = eyeCol;
        return irisMat;
      }

      // Alpha Hair Cards: Eyelashes, Eyebrows, Temple Hairline
      if (mName.includes('Lashes') || mName.includes('Brows') || mName.includes('Hair')) {
        const hairMat = new MeshStandardNodeMaterial({
          transparent: true,
          depthWrite: true,
          alphaTest: 0.16,
          side: THREE.DoubleSide,
          roughness: 0.42,
          metalness: 0.0,
        });
        if (sMat.map) {
          const sample = texture(sMat.map, uv0);
          hairMat.colorNode = sample.rgb;
          hairMat.opacityNode = sample.a;
        } else {
          hairMat.colorNode = color(0x1f1712);
        }
        return hairMat;
      }

      // Upgraded MPFB2 Skin with Micro-Pores, Zonal Lipid Roughness & Subtle Subsurface Terminator Warmth!
      if (mName.includes('Skin')) {
        const skinMat = new MeshPhysicalNodeMaterial({
          roughness: 0.48,
          metalness: 0.0,
          ior: 1.4,
          sheen: 0.12,
          sheenRoughness: 0.65,
        });
        const skinAlb = sMat.map ? texture(sMat.map, uv0).rgb : color(0xc49578);
        // Subtle fake SSS blood-warmth boost along the sun light-to-shadow terminator (Bibel §8: Subsurface-Anmutung über Farbe!)
        const ndl = dot(transformedNormalWorld, sunDirNode);
        const terminatorBand = exp(ndl.sub(0.08).mul(ndl.sub(0.08)).negate().mul(14.0));
        const sssWarmth = color(0xd96b4b).mul(terminatorBand.mul(0.075));
        skinMat.colorNode = skinAlb.add(sssWarmth);
        if (sMat.roughnessMap) {
          skinMat.roughnessNode = texture(sMat.roughnessMap, uv0).g;
        }
        if (sMat.normalMap) {
          skinMat.normalNode = normalMap(texture(sMat.normalMap, uv0), vec2(0.34, 0.34));
        }
        return skinMat;
      }

      // Woven Linen Headscarf, Tunic, Teeth, Tongue
      const isTeeth = mName.includes('Teeth');
      const isTongue = mName.includes('Tongue');
      const stdNode = new MeshStandardNodeMaterial({
        roughness: isTeeth ? 0.26 : sMat.roughness ?? 0.85,
        metalness: 0.0,
      });
      const rawCol = sMat.map ? texture(sMat.map, uv0).rgb : color(sMat.color ?? 0xa8a093);
      // Apply realistic oral-cavity ambient occlusion inside the mouth so unshadowed LightProbe/Sun doesn't over-brighten teeth
      const mouthAO = isTeeth ? float(0.40) : isTongue ? float(0.35) : float(1.0);
      stdNode.colorNode = rawCol.mul(mouthAO);
      if (sMat.roughnessMap) stdNode.roughnessNode = texture(sMat.roughnessMap, uv0).g;
      if (sMat.normalMap) stdNode.normalNode = normalMap(texture(sMat.normalMap, uv0), vec2(1.0, 1.0));
      return stdNode;
    };

    if (Array.isArray(child.material)) {
      child.material = child.material.map((m) => convertCharMat(m as THREE.MeshStandardMaterial));
    } else {
      child.material = convertCharMat(child.material as THREE.MeshStandardMaterial);
    }
  });

  scene.add(npcGltf.scene);

  // Verify 100% NodeMaterial compliance (zero GLSL ShaderMaterial anywhere in scene!)
  let nodeMaterialsOnly = true;
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m instanceof THREE.ShaderMaterial || !('isNodeMaterial' in m)) {
          nodeMaterialsOnly = false;
        }
      }
    }
  });

  // 7. Camera View Management (1.62m Eye-Height Courtyard View vs Hero Head Close-up + Drag Look)
  let currentView: 'courtyard' | 'closeup' = initialView;
  let yawOffset = 0;
  let pitchOffset = 0;
  const baseQuat = new THREE.Quaternion();

  function applyViewPreset(viewMode: 'courtyard' | 'closeup'): void {
    currentView = viewMode;
    yawOffset = 0;
    pitchOffset = 0;

    const preset =
      viewMode === 'closeup' && lighting.headCloseupCamera ? lighting.headCloseupCamera : lighting.camera;
    camera.fov = preset.fovVerticalDeg;
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.position.set(...preset.position);
    camera.lookAt(...preset.target);
    camera.updateProjectionMatrix();
    baseQuat.copy(camera.quaternion);

    // Hide torso-less bust in full courtyard architectural shot unless explicitly toggled
    npcGltf.scene.visible = viewMode === 'closeup' || showBustInCourtyard;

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
    // Story-Cam minimal overlay burn-in test (Bibel §10)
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
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const supportedMime =
    typeof MediaRecorder !== 'undefined'
      ? mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? ''
      : '';

  let recordedBytes = 0;
  let recorderTested = false;
  let recorderDone = !supportedMime;

  const metrics: SpikeMetrics = {
    ready: false,
    backend: backendName,
    tier: initialTier,
    view: currentView,
    triangles: Math.round(envTriangles + (npcGltf.scene.visible ? npcTriangles : 0)),
    drawCalls: 0,
    envTriangles: Math.round(envTriangles),
    npcTriangles: Math.round(npcTriangles),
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
  renderer.setAnimationLoop(() => {
    const callsBefore = renderer.info.render.calls;
    renderer.render(scene, camera);
    const frameDrawCalls = Math.max(1, renderer.info.render.calls - callsBefore);
    // Synchronously copy freshly rendered WebGPU/WebGL2 swapchain image onto 720x1280 2D canvas!
    copyFrameToCompositingCanvas();

    frameCounter++;

    if (frameCounter === 2 && supportedMime && !recorderTested) {
      recorderTested = true;
      try {
        const rec = new MediaRecorder(captureStream, { mimeType: supportedMime, videoBitsPerSecond: 2_500_000 });
        rec.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            recordedBytes += ev.data.size;
            metrics.mediaRecorderBytes = recordedBytes;
          }
        };
        rec.onstop = () => {
          recorderDone = true;
        };
        rec.start(100);
        setTimeout(() => {
          if (rec.state !== 'inactive') {
            rec.requestData();
            rec.stop();
          }
        }, 420);
      } catch {
        recorderDone = true;
      }
    }

    if (frameCounter === 4 || frameCounter % 8 === 0) {
      // Sample 9 points across the 720x1280 composited 2D canvas to prove real 3D pixel readback!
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
      metrics.triangles = Math.round(envTriangles + (npcGltf.scene.visible ? npcTriangles : 0));
      metrics.drawCalls = frameDrawCalls;
      metrics.samplePixelLuma = Number(meanLuma.toFixed(1));
      metrics.samplePixelSpread = Number(spread.toFixed(1));
      metrics.canvasCopyNonEmpty = meanLuma > 8 && spread > 5;

      if (frameCounter >= 16 && (recorderDone || frameCounter >= 40)) {
        metrics.ready = true;
      }

      metricsEl.textContent = [
        `Backend: ${metrics.backend} | NodeMaterial: ${metrics.nodeMaterialsOnly ? 'JA' : 'FEHLER'}`,
        `Tier: ${metrics.tier.toUpperCase()} | Tris: ${metrics.triangles.toLocaleString('de-DE')} | Calls: ${metrics.drawCalls}`,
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
