/**
 * Pure TSL / NodeMaterial Library (Bibel §1, §2, §7, §8, DEC-001, DEC-002, DEC-013, DEC-016)
 *
 * ZERO classical GLSL ShaderMaterial!
 * - Documentary ~5600 K April morning realism (NO bloom, NO fog, NO god rays, NO DOF,
 *   NO vignette, NO color grading/LUTs).
 * - Calibrated against Blender Cycles (`morning_sky.hdr`, unclamped HDR lightmaps scaled by
 *   `lightmapScale`, local trough/well reflection probes) so shadows retain crisp sky-lit depth,
 *   limestone catches grazing morning sun relief, water mirrors the actual courtyard sky/walls,
 *   and olive/fig/blossom foliage transmits subtle morning sunlight.
 * - When `useNodeMaterials` is true (WebGPURenderer: WebGPU or WebGL2 backend),
 *   all custom shaders are built strictly with `three/tsl` NodeMaterials.
 * - When the explicit classic `WebGLRenderer` escape hatch is active (`?renderer=webgl`),
 *   materials fall back to standard physically-based Three.js materials with zero GLSL.
 */

import * as THREE from 'three';
import * as THREE_WEBGPU from 'three/webgpu';
import {
  abs,
  attribute,
  cameraPosition,
  clamp,
  color,
  cos,
  cross,
  dFdx,
  dFdy,
  dot,
  equirectUV,
  exp,
  faceDirection,
  float,
  instanceIndex,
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
  positionLocal,
  positionView,
  positionWorld,
  pow,
  reflect,
  select,
  shadow,
  sin,
  smoothstep,
  texture,
  transformedNormalWorld,
  uniform,
  uv,
  vec2,
  vec3,
} from 'three/tsl';

export interface TimeDrivenMaterialHandle {
  material: THREE.Material;
  setTime: (timeSec: number) => void;
  setEnvMap?: (envMap: THREE.Texture | null) => void;
  dispose: () => void;
}

const DEFAULT_PROBE_FALLBACK_TEX = (() => {
  const data = new Uint8Array([190, 210, 228, 255]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
})();

function createEquirectProbeNode(
  probeTex: THREE.Texture,
  reflDir: ReturnType<typeof vec3>,
  ySignUniform: ReturnType<typeof uniform<number>>,
) {
  const dir = vec3(reflDir.z.negate(), reflDir.y.mul(ySignUniform), reflDir.x);
  return texture(probeTex, equirectUV(dir));
}

/**
 * Epsilon-guarded tangent-space normal perturbation matching `perturbNormal2Arb`.
 * Prevents `det == 0 -> inverseSqrt(0) -> NaN -> #000000` black speckle pixels on meshes
 * containing degenerate UVs (e.g., `PROP_Basket_1` `MAT_GoatHair`, `MESH_GrainSack_Open`,
 * animal end-caps) in both WebGPU and WebGL2-Node backends on Three.js r174.
 */
function safeNormalMap(
  texNode: ReturnType<typeof texture>,
  uvNode: ReturnType<typeof uv>,
  scaleNode: ReturnType<typeof vec2>,
) {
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
}

/**
 * Luminous, airy April morning sky dome matching Blender Cycles `morning_sky.hdr`
 * (measured zenith B/R ≈ 2.35, clean pale horizon, soft directional solar aureole,
 * and ultra-subtle drifting high-altitude cirrus wisps — NO god rays, NO fog, NO bloom).
 */
export function createSpringSkyDome(
  useNodeMaterials: boolean,
  sunDirection?: THREE.Vector3,
): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(195, 32, 20);
  const sunDirVec = (sunDirection ?? new THREE.Vector3(0.34, 0.8511, 0.4)).clone().normalize();

  if (useNodeMaterials) {
    const mat = new THREE_WEBGPU.MeshBasicNodeMaterial();
    mat.side = THREE.BackSide;
    mat.depthWrite = false;

    const dir = positionLocal.normalize();
    const h = clamp(dir.y, float(0.0), float(1.0));
    const sunDirNode = vec3(sunDirVec.x, sunDirVec.y, sunDirVec.z);

    // Calibrated linear sky radiance tuned for neutral AgX (exposure = 1.0):
    // keeps clear spring morning blue visible above the cream limestone parapets
    // without blowing past AgX's desaturation knee into dull grey-white.
    const horizon = color(0xeaecef).mul(1.16);
    const midSky = color(0x9ec0dc).mul(0.98);
    const zenith = color(0x5587b8).mul(0.86);

    const lowBlend = mix(horizon, midSky, smoothstep(float(0.0), float(0.24), h));
    const baseSky = mix(lowBlend, zenith, smoothstep(float(0.18), float(0.82), h));

    // Subtle Rayleigh/Mie solar glow around the actual morning sun direction
    const sunCos = clamp(dot(dir, sunDirNode), float(0.0), float(1.0));
    const broadGlow = pow(sunCos, float(8.0)).mul(0.24);
    const coreGlow = pow(sunCos, float(48.0)).mul(0.38);
    const horizonBand = exp(h.negate().mul(7.5)).mul(0.08);

    // Very soft high-altitude wispy Mediterranean morning cirrus (imperceptibly subtle, not overcast)
    const cloudUV = dir.xz.div(max(dir.y, float(0.18))).mul(1.35);
    const cloudNoise = mx_noise_float(vec3(cloudUV.x, float(0.0), cloudUV.y));
    const cloudDetail = mx_noise_float(vec3(cloudUV.x.mul(2.4), float(1.7), cloudUV.y.mul(2.1)));
    const cloudMask = smoothstep(float(0.36), float(0.82), cloudNoise.mul(0.72).add(cloudDetail.mul(0.28)))
      .mul(smoothstep(float(0.08), float(0.32), h))
      .mul(0.16);

    const skyCol = baseSky
      .add(color(0xfff5e4).mul(broadGlow.add(coreGlow)))
      .add(color(0xedeae2).mul(horizonBand));
    mat.colorNode = mix(skyCol, color(0xf7f7f5).mul(1.08), cloudMask);

    const dome = new THREE.Mesh(skyGeo, mat);
    dome.name = 'ENV_SkyDome';
    dome.frustumCulled = false;
    return dome;
  }

  // Non-GLSL vertex-color gradient fallback for classic WebGLRenderer
  const pos = skyGeo.getAttribute('position') as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const cHorizon = new THREE.Color(0xe6e8ea);
  const cMid = new THREE.Color(0x9abbd6);
  const cZenith = new THREE.Color(0x5280ad);
  const cSun = new THREE.Color(0xfff4e2);
  const tmp = new THREE.Color();
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const h = THREE.MathUtils.clamp(v.y, 0, 1);
    const t1 = THREE.MathUtils.smoothstep(h, 0.0, 0.24);
    const t2 = THREE.MathUtils.smoothstep(h, 0.18, 0.82);
    tmp.copy(cHorizon).lerp(cMid, t1).lerp(cZenith, t2);
    const sunDot = Math.max(0, v.dot(sunDirVec));
    tmp.lerp(cSun, Math.pow(sunDot, 10) * 0.28);
    colors[i * 3 + 0] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const fallbackMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const dome = new THREE.Mesh(skyGeo, fallbackMat);
  dome.name = 'ENV_SkyDome';
  dome.frustumCulled = false;
  return dome;
}

export type WaterSurfaceKind = 'trough' | 'well' | 'mikveh';

/**
 * Documentary mineral water surface for `WaterTrough_Surface`, `CourtyardWell_Water`,
 * and `Mikveh_Water`.
 * - Samples the real local baked Reflection Probe (walls, pergola & spring-blue sky!)
 *   with automatic `flipY` orientation handling for both `.hdr` and `.ktx2` probes.
 * - Organic noise-warped capillary ripples around the pouring pitcher impact (no bullseye rings).
 * - Crisp Schlick Fresnel (`IOR 1.333`), deep mineral stone depth tint, delicate aeration foam,
 *   and sunlit specular sparkles.
 */
export function createWaterSurfaceMaterial(options: {
  isTrough: boolean;
  kind?: WaterSurfaceKind;
  sunDirection: THREE.Vector3;
  reflectionProbeMap?: THREE.Texture | null;
  rippleCenterWorld?: THREE.Vector3 | null;
  useNodeMaterials: boolean;
}): TimeDrivenMaterialHandle {
  const {
    isTrough,
    kind = isTrough ? 'trough' : 'well',
    sunDirection,
    reflectionProbeMap = null,
    rippleCenterWorld = null,
    useNodeMaterials,
  } = options;

  const isFlowingTrough = kind === 'trough';
  const isMikveh = kind === 'mikveh';

  if (useNodeMaterials) {
    const uTime = uniform(0.0);
    const uHasProbe = uniform(reflectionProbeMap ? 1.0 : 0.0);
    const uProbeYSign = uniform(reflectionProbeMap && !reflectionProbeMap.flipY ? -1.0 : 1.0);
    const uSunDir = uniform(sunDirection.clone().normalize());
    const rippleXZ = rippleCenterWorld
      ? new THREE.Vector2(rippleCenterWorld.x, rippleCenterWorld.z)
      : new THREE.Vector2(1.0674, 1.3501);
    const uRippleWorldXZ = uniform(rippleXZ);

    const mat = new THREE_WEBGPU.MeshStandardNodeMaterial();
    mat.lightsNode = lights([]);
    mat.roughness = 0.028;
    mat.metalness = 0.0;
    mat.transparent = !isMikveh;
    if (reflectionProbeMap) {
      mat.envMap = reflectionProbeMap;
    }

    const deltaXZ = positionWorld.xz.sub(uRippleWorldXZ);
    const noiseWarp = mx_noise_float(
      positionWorld.mul(4.8).add(vec3(uTime.mul(0.26), float(0.0), uTime.mul(-0.14))),
    )
      .sub(0.5)
      .mul(0.036);
    const organicDist = length(deltaXZ).add(noiseWarp);

    // Gentle organic capillary ripples only on the trough receiving the pitcher stream
    const rippleMask = isFlowingTrough ? float(1.0) : float(0.0);
    const ringWave = sin(organicDist.mul(44.0).sub(uTime.mul(4.6)))
      .mul(exp(organicDist.negate().mul(3.6)))
      .mul(rippleMask);

    // Soft cross-drifting breeze micro-ripples on all standing water surfaces
    const breeze1 = mx_noise_float(
      positionWorld.mul(10.5).add(vec3(uTime.mul(0.35), float(0.0), uTime.mul(-0.26))),
    ).sub(0.5);
    const breeze2 = mx_noise_float(
      positionWorld.mul(22.0).add(vec3(uTime.mul(-0.22), float(0.0), uTime.mul(0.41))),
    ).sub(0.5);

    const radialDir = deltaXZ.div(length(deltaXZ).add(0.001));
    const waveNx = radialDir.x.mul(ringWave.mul(0.034)).add(breeze1.mul(0.022)).add(breeze2.mul(0.01));
    const waveNz = radialDir.y.mul(ringWave.mul(0.034)).add(breeze1.mul(0.022)).add(breeze2.mul(0.01));
    const waveN = normalize(vec3(waveNx, float(1.0), waveNz));
    mat.normalNode = waveN;

    // Gentle physical vertex heave on trough surface near pitcher splash
    if (isFlowingTrough) {
      const heave = sin(organicDist.mul(36.0).sub(uTime.mul(4.6)))
        .mul(exp(organicDist.negate().mul(4.0)))
        .mul(0.0038);
      mat.positionNode = positionLocal.add(vec3(float(0.0), heave, float(0.0)));
    }

    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const reflDir = reflect(viewDir.negate(), waveN);

    const sampledProbeNode = createEquirectProbeNode(
      reflectionProbeMap ?? DEFAULT_PROBE_FALLBACK_TEX,
      reflDir,
      uProbeYSign,
    );
    const sampledProbe = sampledProbeNode.rgb.mul(1.22);
    const fallbackSky = mix(
      color(0x9a8f80).mul(0.45),
      color(0x99bcd8).mul(0.95),
      smoothstep(float(-0.08), float(0.58), reflDir.y),
    );
    const envReflect = mix(fallbackSky, sampledProbe, uHasProbe);

    // Schlick Fresnel (water IOR 1.333) tuned so grazing views reflect sky/walls vividly
    // while top-down views reveal deep mineral limestone water
    const nDotV = clamp(max(dot(viewDir, waveN), float(0.0)), float(0.0), float(1.0));
    const fresnel = clamp(
      float(0.14).add(float(0.86).mul(pow(float(1.0).sub(nDotV), float(3.0)))),
      float(0.14),
      float(0.96),
    );

    const deepWater = isMikveh
      ? color(0x162426)
      : isFlowingTrough
        ? color(0x182728)
        : color(0x0f1819);
    const sunHalf = normalize(uSunDir.add(viewDir));
    const sunGlint = pow(max(dot(waveN, sunHalf), float(0.0)), float(180.0)).mul(1.55);
    const impactFoam = isFlowingTrough
      ? exp(organicDist.negate().mul(30.0))
          .mul(float(0.28).add(sin(uTime.mul(14.0)).mul(0.07)))
      : float(0.0);

    mat.colorNode = color(0x000000);
    mat.emissiveNode = mix(deepWater.mul(0.62), envReflect, fresnel.mul(0.95))
      .add(color(0xfff7ea).mul(sunGlint))
      .add(color(0xe4edf2).mul(impactFoam));
    mat.opacityNode = isMikveh ? float(1.0) : float(0.94);

    return {
      material: mat,
      setTime: (t: number) => {
        uTime.value = t;
      },
      setEnvMap: (env: THREE.Texture | null) => {
        if (env) {
          sampledProbeNode.value = env;
          uHasProbe.value = 1.0;
          uProbeYSign.value = env.flipY ? 1.0 : -1.0;
          mat.envMap = env;
        } else {
          uHasProbe.value = 0.0;
          mat.envMap = null;
        }
        mat.needsUpdate = true;
      },
      dispose: () => {
        mat.envMap = null;
        mat.dispose();
      },
    };
  }

  // Non-GLSL physical water fallback for classic WebGLRenderer
  const rippleBump = createProceduralRippleBumpTexture(isFlowingTrough);
  const mat = new THREE.MeshPhysicalMaterial({
    color: isMikveh ? 0x1c3033 : isFlowingTrough ? 0x203334 : 0x142022,
    roughness: 0.04,
    metalness: 0.06,
    ior: 1.333,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    bumpMap: rippleBump,
    bumpScale: isFlowingTrough ? 0.016 : 0.007,
    envMap: reflectionProbeMap,
    envMapIntensity: 1.3,
    transparent: !isMikveh,
    opacity: isMikveh ? 1.0 : 0.93,
  });

  return {
    material: mat,
    setTime: (t: number) => {
      rippleBump.offset.set(Math.sin(t * 0.45) * 0.04, (t * 0.14) % 1);
    },
    setEnvMap: (env: THREE.Texture | null) => {
      mat.envMap = env;
      mat.needsUpdate = true;
    },
    dispose: () => {
      mat.envMap = null;
      mat.bumpMap = null;
      rippleBump.dispose();
      mat.dispose();
    },
  };
}

/**
 * Transparent glossy pouring water stream (`PROP_Water_Stream` / `SpilledWaterStream`)
 * and aerated splash crown (`PROP_WaterSplash`).
 * Samples local trough reflection probe + crisp sunlight glints + laminar ripples.
 */
export function createWaterStreamMaterial(options: {
  sunDirection: THREE.Vector3;
  reflectionProbeMap?: THREE.Texture | null;
  isSplash?: boolean;
  useNodeMaterials: boolean;
}): TimeDrivenMaterialHandle {
  const { sunDirection, reflectionProbeMap = null, isSplash = false, useNodeMaterials } = options;

  if (useNodeMaterials) {
    const uTime = uniform(0.0);
    const uHasProbe = uniform(reflectionProbeMap ? 1.0 : 0.0);
    const uProbeYSign = uniform(reflectionProbeMap && !reflectionProbeMap.flipY ? -1.0 : 1.0);
    const uSunDir = uniform(sunDirection.clone().normalize());

    const mat = new THREE_WEBGPU.MeshPhysicalNodeMaterial();
    mat.lightsNode = lights([]);
    mat.transparent = true;
    mat.depthWrite = false;
    mat.roughness = isSplash ? 0.045 : 0.02;
    mat.metalness = 0.0;
    mat.ior = 1.333;
    mat.clearcoat = 1.0;
    mat.clearcoatRoughness = 0.01;
    mat.side = THREE.DoubleSide;

    const wobble = sin(positionLocal.y.mul(44.0).add(uTime.mul(22.0))).mul(isSplash ? 0.001 : 0.0022);
    mat.positionNode = positionLocal.add(vec3(wobble, float(0.0), float(0.0)));

    const flowRipple = sin(positionWorld.y.mul(68.0).add(uTime.mul(22.0))).mul(0.5).add(0.5);
    const fineRipple = mx_noise_float(
      positionWorld.mul(26.0).add(vec3(float(0.0), uTime.mul(9.5), float(0.0))),
    );
    const nStream = normalize(
      normalWorld.add(
        vec3(
          fineRipple.sub(0.5).mul(0.18),
          flowRipple.sub(0.5).mul(0.12),
          fineRipple.sub(0.5).mul(0.18),
        ),
      ),
    );

    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const reflDir = reflect(viewDir.negate(), nStream);
    const sampledProbeNode = createEquirectProbeNode(
      reflectionProbeMap ?? DEFAULT_PROBE_FALLBACK_TEX,
      reflDir,
      uProbeYSign,
    );
    const sampledProbe = sampledProbeNode.rgb;
    const fallbackRefl = color(0xc7dae8);
    const probeCol = mix(fallbackRefl, sampledProbe, uHasProbe);

    const nDotV = clamp(abs(dot(nStream, viewDir)), float(0.0), float(1.0));
    const fres = clamp(float(0.12).add(float(0.88).mul(pow(float(1.0).sub(nDotV), float(3.0)))), float(0.12), float(0.96));
    const halfVec = normalize(uSunDir.add(viewDir));
    const sunSpec = pow(max(dot(nStream, halfVec), float(0.0)), float(64.0));

    const waterTint = isSplash ? color(0xe4edf2) : color(0xc9dae0);
    mat.colorNode = color(0x000000);
    mat.emissiveNode = mix(waterTint.mul(0.32), probeCol, float(0.72))
      .mul(fres.mul(isSplash ? 0.92 : 0.78))
      .add(color(0xfffaf0).mul(sunSpec.mul(isSplash ? 1.55 : 1.25).add(flowRipple.mul(0.14))));
    mat.opacityNode = isSplash
      ? clamp(float(0.42).add(fres.mul(0.42)).add(sunSpec.mul(0.34)), float(0.36), float(0.9))
      : clamp(float(0.24).add(fres.mul(0.52)).add(flowRipple.mul(0.1)), float(0.22), float(0.84));

    return {
      material: mat,
      setTime: (t: number) => {
        uTime.value = t;
      },
      setEnvMap: (env: THREE.Texture | null) => {
        if (env) {
          sampledProbeNode.value = env;
          uHasProbe.value = 1.0;
          uProbeYSign.value = env.flipY ? 1.0 : -1.0;
          mat.envMap = env;
        } else {
          uHasProbe.value = 0.0;
          mat.envMap = null;
        }
        mat.needsUpdate = true;
      },
      dispose: () => {
        mat.envMap = null;
        mat.dispose();
      },
    };
  }

  const streamTex = createProceduralStreamStreakTexture();
  const mat = new THREE.MeshPhysicalMaterial({
    color: isSplash ? 0xeef6fa : 0xe4f1f7,
    roughness: 0.04,
    metalness: 0.02,
    ior: 1.333,
    clearcoat: 1.0,
    alphaMap: streamTex,
    envMap: reflectionProbeMap,
    envMapIntensity: 1.35,
    transparent: true,
    opacity: isSplash ? 0.82 : 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  return {
    material: mat,
    setTime: (t: number) => {
      streamTex.offset.y = -(t * 2.4) % 1;
    },
    setEnvMap: (env: THREE.Texture | null) => {
      mat.envMap = env;
      mat.needsUpdate = true;
    },
    dispose: () => {
      mat.envMap = null;
      mat.alphaMap = null;
      streamTex.dispose();
      mat.dispose();
    },
  };
}

/**
 * Applies baked Cycles HDR lightmaps strictly on UV1 (`TEXCOORD_1`) with full Cycles parity:
 * - Disables real-time scene lights (`lightsNode = lights([])`) so static architecture is
 *   NEVER double-/triple-lit!
 * - Uses tiny physically calibrated cool sky fill instead of a flat milky grey floor,
 *   restoring rich doorway cavities, pergola shade, and cool-sky-vs-warm-sun separation.
 * - Integrates `COLOR_0` vertex weathering/dust/wetness, macro world-space limestone break-up,
 *   grazing morning sun normal-relief modulation, real-time dynamic sun shadows on sunlit paving,
 *   and subtle wet-stone sheen around the water trough reflecting the local probe.
 */
export function applyStaticEnvLightmap(
  mesh: THREE.Mesh,
  lightmapTex: THREE.Texture,
  lightmapIntensity: number,
  useNodeMaterials: boolean,
  options?: {
    sunDirection?: THREE.Vector3;
    sunLight?: THREE.DirectionalLight | null;
    wetProbeMap?: THREE.Texture | null;
    enableRealtimeShadow?: boolean;
  },
): void {
  const srcMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  if (!srcMat) return;

  const savedSrc = (srcMat.userData?.__staticEnvSrc as
    | {
        name: string;
        color?: THREE.Color;
        map?: THREE.Texture | null;
        normalMap?: THREE.Texture | null;
      }
    | undefined);
  const std = srcMat as THREE.MeshStandardMaterial;
  const matName = savedSrc?.name ?? (std.name || '');
  const srcColor = savedSrc?.color ?? std.color;
  const srcMap = savedSrc !== undefined ? savedSrc.map : std.map;
  const srcNormalMap = savedSrc !== undefined ? savedSrc.normalMap : std.normalMap;
  const meshName = mesh.name || '';

  const hasUV0 = Boolean(mesh.geometry.getAttribute('uv'));
  const hasUV1 = Boolean(mesh.geometry.getAttribute('uv1'));
  if (!hasUV1 && hasUV0) {
    mesh.geometry.setAttribute('uv1', mesh.geometry.getAttribute('uv'));
  }

  if (useNodeMaterials) {
    const nodeMat = new THREE_WEBGPU.MeshStandardNodeMaterial();
    nodeMat.name = `${matName || meshName}_TSLLightmapped`;
    nodeMat.userData.__staticEnvSrc = {
      name: matName,
      color: srcColor ? srcColor.clone() : undefined,
      map: srcMap ?? null,
      normalMap: srcNormalMap ?? null,
    };
    nodeMat.lightsNode = lights([]);
    nodeMat.roughness = 0.9;
    nodeMat.metalness = 0.0;

    const uv0 = hasUV0 ? uv(0) : null;
    const uv1 = hasUV1 || hasUV0 ? uv(1) : null;

    let baseCol = srcMap && uv0
      ? meshName.startsWith('ENV_Aliyah_') && srcColor
        ? texture(srcMap, uv0).rgb.mul(color(srcColor))
        : texture(srcMap, uv0).rgb
      : color(srcColor ?? new THREE.Color(0xc4bcae));

    // Subtle macro world-space mineral variation (eliminates flat repetitive tiling on plaster/stone)
    const macroNoise = mx_noise_float(positionWorld.mul(0.85));
    const hasVertexColor = Boolean(mesh.geometry.getAttribute('color'));
    const vCol = hasVertexColor ? attribute('color', 'vec3') : vec3(0.5, 0.0, 0.4);
    const varFactor = clamp(macroNoise.add(vCol.x).mul(0.5), float(0.0), float(1.0));
    baseCol = baseCol.mul(mix(float(0.89), float(1.10), varFactor));

    const isEarth = matName.includes('Earth') || matName.includes('Paving') || meshName.includes('Ground');
    const isTrough = meshName.includes('WaterTrough') || matName.includes('Trough');
    const isTimber = matName.includes('Timber') || matName.includes('OliveWood') || meshName.includes('Timber') || meshName.includes('Doorway');
    const isAliyah = meshName.startsWith('ENV_Aliyah_');
    const isDimInterior =
      matName.includes('DimInterior') || meshName.includes('DimInterior') || meshName.includes('Interior');

    const wearStrength = isEarth ? 0.035 : isAliyah ? 0.06 : 0.14;
    const wearCol = isTimber ? color(0x6b6154) : color(0xbcb5a8);
    baseCol = mix(baseCol, wearCol, clamp(vCol.z.mul(wearStrength), float(0.0), float(0.32)));

    const dirtCol = isAliyah
      ? color(0x2d241c)
      : isEarth || isTrough
        ? color(0x3a2f27)
        : color(0x4a4239);
    baseCol = mix(
      baseCol,
      dirtCol,
      clamp(vCol.y.mul(isTrough || isEarth ? 0.56 : isAliyah ? 0.52 : 0.34), float(0.0), float(0.68)),
    );

    if (srcNormalMap && uv0) {
      nodeMat.normalNode = safeNormalMap(texture(srcNormalMap, uv0), uv0, vec2(1.08, 1.08));
    } else {
      const reconstructedNormal = normalize(cross(dFdx(positionWorld), dFdy(positionWorld)));
      nodeMat.normalNode = normalize(mix(normalWorld, reconstructedNormal, float(0.18)));
    }

    // Preserve 100% of Cycles dynamic range & cool-shadow contrast above the toe while
    // lifting zeroed UV1-overlap quoin faces gently to cool sky-bounce limestone shade (zero black blocks!).
    // Inside the Aliyah living room, keep a tiny WARM lime-bounce toe so shaded walls never turn cold blue-grey!
    const lmRaw = (uv1 ? texture(lightmapTex, uv1).rgb : vec3(0.45, 0.45, 0.45))
      .mul(float(lightmapIntensity));
    const safeSkyToe = isDimInterior
      ? vec3(0.012, 0.012, 0.014)
      : isAliyah
        ? vec3(0.022, 0.019, 0.015)
        : vec3(0.072, 0.08, 0.092);
    const lmIrr = max(lmRaw, safeSkyToe);

    // Subtle grazing morning sun relief modulation driven by normal map inside sunlit zones only
    const sunDirVec = (options?.sunDirection ?? new THREE.Vector3(0.34, 0.8511, 0.4)).clone().normalize();
    const sunDirNode = vec3(sunDirVec.x, sunDirVec.y, sunDirVec.z);
    const nDotLDetail = clamp(dot(transformedNormalWorld, sunDirNode), float(0.14), float(1.35));
    const nDotLGeom = clamp(dot(normalWorld, sunDirNode), float(0.24), float(1.05));
    const sunPresence = smoothstep(float(0.55), float(1.55), luminance(lmIrr));
    const detailRatio = mix(
      float(1.0),
      clamp(nDotLDetail.div(nDotLGeom), float(0.68), float(1.36)),
      sunPresence.mul(0.75),
    );

    let emissiveOut = baseCol.mul(lmIrr).mul(detailRatio);

    // Dynamic real-time shadow attenuation on sunlit ground so characters/props ground crisply.
    // Guard against WebGPURenderer's ShadowNode null-shadowMap crash when shadowMap.enabled === false (low/blob tier).
    const allowDynShadow = options?.enableRealtimeShadow ?? Boolean(options?.sunLight?.castShadow);
    if (isEarth && options?.sunLight && allowDynShadow) {
      const dynShadowNode = shadow(options.sunLight);
      const dynShadowAtten = mix(float(1.0), mix(float(0.40), float(1.0), dynShadowNode), sunPresence);
      emissiveOut = emissiveOut.mul(dynShadowAtten);
      mesh.receiveShadow = true;
    } else {
      mesh.receiveShadow = false;
    }

    // Subtle wet limestone sheen around the trough & splash zone reflecting local probe + sun
    if ((isTrough || isEarth) && hasVertexColor) {
      const wetMask = smoothstep(float(0.32), float(0.88), vCol.y);
      const viewDir = normalize(cameraPosition.sub(positionWorld));
      const reflDir = reflect(viewDir.negate(), transformedNormalWorld);
      const wetProbeTex = options?.wetProbeMap ?? null;
      const wetEnv = wetProbeTex
        ? createEquirectProbeNode(
            wetProbeTex,
            reflDir,
            uniform(wetProbeTex.flipY ? 1.0 : -1.0),
          ).rgb
        : mix(color(0x8d8274), color(0xb7cee3), smoothstep(float(0.0), float(0.65), reflDir.y));
      const ndv = clamp(max(dot(viewDir, transformedNormalWorld), float(0.0)), float(0.0), float(1.0));
      const wetFres = clamp(float(0.05).add(float(0.95).mul(pow(float(1.0).sub(ndv), float(3.8)))), float(0.05), float(0.85));
      const sunHalf = normalize(sunDirNode.add(viewDir));
      const wetSun = pow(max(dot(transformedNormalWorld, sunHalf), float(0.0)), float(64.0));
      emissiveOut = emissiveOut
        .add(wetEnv.mul(wetFres.mul(wetMask).mul(0.28)))
        .add(color(0xfff7ea).mul(wetSun.mul(wetMask).mul(0.22)));
    }

    nodeMat.colorNode = color(0x000000);
    nodeMat.emissiveNode = emissiveOut;
    mesh.material = nodeMat;
    mesh.castShadow = false;
    return;
  }

  // Fallback for classic WebGLRenderer
  if (std.isMeshStandardMaterial) {
    std.lightMap = lightmapTex;
    std.lightMapIntensity = lightmapIntensity;
    std.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
  }
}

/**
 * Upgrades dynamic / foreground `PROP_*` and `ANIMAL_*` materials to crisp TSL NodeMaterials
 * with baked object AO (`occlusionTexture`), `COLOR_0` cavity/wetness shading, woven cloth sheen,
 * and subtle backlit solar translucency on thin olive/fig/blossom/herb spring foliage.
 */
export function upgradeDynamicPropMaterial(
  mesh: THREE.Mesh,
  srcMat: THREE.Material,
  sunDirection: THREE.Vector3,
  anisotropy: number,
  useNodeMaterials: boolean,
): THREE.Material {
  const std = srcMat as THREE.MeshStandardMaterial;
  if (!std || !std.isMeshStandardMaterial) return srcMat;

  if (std.map) std.map.anisotropy = anisotropy;
  if (std.normalMap) std.normalMap.anisotropy = anisotropy;
  if (std.roughnessMap) std.roughnessMap.anisotropy = anisotropy;

  const meshName = mesh.name || '';
  const matName = std.name || '';
  const hasUV0 = Boolean(mesh.geometry.getAttribute('uv'));
  const hasVertexColor = Boolean(mesh.geometry.getAttribute('color'));

  const isFoliage =
    matName.includes('Leaf') ||
    matName.includes('Foliage') ||
    matName.includes('Flora_Atlas') ||
    matName.includes('Blossom') ||
    matName.includes('Herb') ||
    matName.includes('Grass') ||
    matName.includes('Chamomile') ||
    matName.includes('Mustard');
  const isBark = matName.includes('Bark');
  const isAnimalCoat =
    matName === 'MAT_Goat_Coat' || matName === 'MAT_Donkey_Coat';
  const isAnimalEye = matName === 'MAT_Animal_Eye';
  const isBirdPlumage =
    matName === 'MAT_Dove_Plumage' || matName === 'MAT_Sparrow_Plumage';
  const isReptileScales = matName === 'MAT_Hardun_Scales';
  const isAlphaCutout =
    std.alphaTest > 0 || matName.includes('Cutout') || matName.includes('Flora_Atlas');
  const alphaCutoff = std.alphaTest > 0 ? std.alphaTest : 0.30;
  const isFabric =
    matName.includes('Cloth_') ||
    matName.includes('Textile') ||
    meshName.includes('Cloth') ||
    meshName.includes('Curtain') ||
    meshName.includes('Cloak') ||
    matName.includes('GoatHair');
  const isAliyahProp = meshName.startsWith('PROP_Aliyah_');
  const isDouble =
    isFoliage ||
    isAlphaCutout ||
    isFabric ||
    meshName.includes('Basket') ||
    meshName.includes('Straw') ||
    meshName.includes('Shavings') ||
    meshName.includes('Pergola') ||
    meshName.includes('Canopy') ||
    std.side === THREE.DoubleSide;

  if (!useNodeMaterials) {
    if (isDouble) std.side = THREE.DoubleSide;
    if (isAnimalEye) {
      std.roughness = 0.04;
      std.envMapIntensity = 1.5;
    } else if (isReptileScales) {
      std.roughness = 0.48;
    }
    if (isAlphaCutout) {
      std.alphaTest = alphaCutoff;
      std.transparent = false;
      std.depthWrite = true;
    }
    if (std.aoMap) std.aoMapIntensity = Math.max(0.9, std.aoMapIntensity || 1.0);
    std.needsUpdate = true;
    return std;
  }

  const nodeMat = new THREE_WEBGPU.MeshPhysicalNodeMaterial({
    roughness: isAnimalEye
      ? 0.04
      : isReptileScales
        ? 0.48
        : isFoliage
          ? 0.62
          : isBark
            ? 0.90
            : (std.roughness ?? 0.85),
    metalness: std.metalness ?? 0.0,
    clearcoat: isAnimalEye ? 1.0 : isReptileScales ? 0.16 : 0.0,
    clearcoatRoughness: isAnimalEye ? 0.025 : isReptileScales ? 0.40 : 0.0,
    sheen: isAnimalCoat ? 0.52 : isBirdPlumage ? 0.38 : isFabric ? 0.28 : 0.0,
    sheenRoughness: isAnimalCoat ? 0.62 : isBirdPlumage ? 0.58 : 0.82,
    alphaTest: isAlphaCutout ? alphaCutoff : 0.0,
    transparent: false,
    depthWrite: true,
    side: isDouble ? THREE.DoubleSide : THREE.FrontSide,
  });
  nodeMat.name = `${matName || meshName}_TSLProp`;

  const uv0 = hasUV0 ? uv(0) : null;
  const mapSample = std.map && uv0 ? texture(std.map, uv0) : null;
  let pCol = mapSample ? mapSample.rgb : color(std.color ?? new THREE.Color(0x9b745a));
  if (isAlphaCutout && mapSample) {
    nodeMat.opacityNode = mapSample.a;
  }
  if (
    std.map &&
    std.color &&
    (std.color.r < 0.99 || std.color.g < 0.99 || std.color.b < 0.99)
  ) {
    pCol = pCol.mul(color(std.color));
  }

  // Baked object-level ambient occlusion on UV0 (non-tiled props)
  if (std.aoMap && uv0) {
    const aoVal = texture(std.aoMap, uv0).r;
    nodeMat.aoNode = aoVal;
    pCol = pCol.mul(mix(float(0.48), float(1.0), aoVal));
  }

  // Dynamic indoor Aliyah hanging props (curtains, hung cloak, hanging basket, herb bundle):
  // Disable outdoor real-time sunLight piercing the roof and shade with warm calibrated indoor bounce
  // so they blend 1:1 with the baked Cycles room while still swaying gently in the morning breeze!
  if (isAliyahProp) {
    const indoorMat = new THREE_WEBGPU.MeshStandardNodeMaterial({
      roughness: isFoliage ? 0.78 : 0.92,
      metalness: 0.0,
      alphaTest: isAlphaCutout ? alphaCutoff : 0.0,
      transparent: false,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    indoorMat.name = `${matName || meshName}_TSLAliyahIndoor`;
    indoorMat.lightsNode = lights([]);
    if (isAlphaCutout && mapSample) {
      indoorMat.opacityNode = mapSample.a;
    }
    if (std.normalMap && uv0) {
      indoorMat.normalNode = safeNormalMap(texture(std.normalMap, uv0), uv0, vec2(0.85, 0.85));
    }
    const nUp = clamp(normalWorld.y.mul(0.5).add(0.5), float(0.0), float(1.0));
    const nSun = clamp(dot(normalWorld, vec3(sunDirection.x, sunDirection.y, sunDirection.z)).mul(0.5).add(0.5), float(0.0), float(1.0));
    const isWindowCurtain = meshName.includes('Curtain');
    const indoorIrr = isWindowCurtain
      ? mix(vec3(0.22, 0.195, 0.168), vec3(0.58, 0.525, 0.455), nSun.mul(0.75).add(nUp.mul(0.25)))
      : mix(vec3(0.068, 0.061, 0.052), vec3(0.155, 0.140, 0.118), nUp.mul(0.65).add(nSun.mul(0.35)));
    indoorMat.colorNode = color(0x000000);
    indoorMat.emissiveNode = pCol.mul(indoorIrr);
    return indoorMat;
  }

  // Cavity AO & moisture sheen from COLOR_0 on sculpted props (skip animals & indoor hanging props)
  if (hasVertexColor && !meshName.includes('ANIMAL_') && !isAliyahProp && !isFoliage) {
    const vc = attribute('color', 'vec3');
    const cavityAO = mix(float(0.36), float(1.0), smoothstep(float(0.08), float(0.65), vc.z));
    pCol = pCol.mul(cavityAO);
    pCol = mix(pCol, color(0x2b221b), clamp(vc.y.mul(0.32), float(0.0), float(0.5)));
    if (matName.includes('Terracotta') && uv0) {
      const baseR = std.roughnessMap ? texture(std.roughnessMap, uv0).g : float(0.8);
      nodeMat.roughnessNode = clamp(baseR.sub(vc.y.mul(0.46)), float(0.18), float(0.92));
    }
  } else if (std.roughnessMap && uv0) {
    nodeMat.roughnessNode = texture(std.roughnessMap, uv0).g;
  }

  nodeMat.colorNode = pCol;
  if (std.normalMap && uv0) {
    const nScale = isReptileScales ? 1.15 : isAnimalCoat ? 0.95 : isFoliage ? 0.68 : isBark ? 1.15 : 0.88;
    nodeMat.normalNode = safeNormalMap(texture(std.normalMap, uv0), uv0, vec2(nScale, nScale));
  }

  // Physically motivated fur fuzz / feather rim sheen / glossy cornea / backlit spring foliage
  if (isAnimalCoat || isBirdPlumage) {
    const sunDirVec = sunDirection.clone().normalize();
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const nNorm = normalize(normalWorld);
    const ndotv = clamp(dot(nNorm, viewDir), float(0.0), float(1.0));
    const fresnel = pow(max(float(1.0).sub(ndotv), float(1e-4)), float(2.7));
    const sunWrap = clamp(
      dot(nNorm, vec3(sunDirVec.x, sunDirVec.y, sunDirVec.z)).mul(0.5).add(0.5),
      float(0.0),
      float(1.0),
    );
    const rimTint = isAnimalCoat ? color(0xf3ead8) : color(0xeaf0f4);
    const rimAmp = isAnimalCoat ? float(0.11) : float(0.075);
    nodeMat.emissiveNode = pCol.mul(rimTint).mul(fresnel.mul(sunWrap).mul(rimAmp));
  } else if (isAnimalEye) {
    nodeMat.envMapIntensity = 1.5;
  } else if (isFoliage) {
    const sunDirVec = sunDirection.clone().normalize();
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const backDot = pow(
      max(clamp(dot(viewDir, vec3(-sunDirVec.x, -sunDirVec.y, -sunDirVec.z)), float(0.0), float(1.0)), float(1e-4)),
      float(2.6),
    );
    const leafLift = pCol.mul(color(0xedf0cc)).mul(backDot.mul(0.42).add(0.035));
    nodeMat.emissiveNode = leafLift;
  }

  return nodeMat;
}

/**
 * Pure TSL flapping-and-gliding shader for April Common Swifts (Apus apus, 1 single draw call!).
 * Drives authentic alternating rapid wingbeat bursts (~7.8 Hz with outer-primary phase lag)
 * followed by taut crescent-wing glides, per instance via `instanceIndex`.
 */
export function createJerusalemSwiftMaterial(
  sunDirection: THREE.Vector3,
  useNodeMaterials: boolean,
): TimeDrivenMaterialHandle {
  if (!useNodeMaterials) {
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    return {
      material: mat,
      setTime: () => {},
      dispose: () => mat.dispose(),
    };
  }

  const uTime = uniform(0.0);
  const sunDirNorm = sunDirection.clone().normalize();
  const mat = new THREE_WEBGPU.MeshStandardNodeMaterial({
    roughness: 0.74,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  mat.name = 'MAT_JerusalemSwift_TSL';

  const idxF = float(instanceIndex);
  // Staggered burst-glide cycle per swift (~3.8 s period: ~45% flapping burst, ~55% soaring glide)
  const burstWave = sin(uTime.mul(1.65).add(idxF.mul(2.17)));
  const flapEnv = smoothstep(float(0.05), float(0.48), burstWave);
  const spanDist = abs(positionLocal.x);
  const outerLag = spanDist.mul(3.4);
  const wingPhase = uTime.mul(26.0).add(idxF.mul(1.73)).sub(outerLag);
  // Articulated arched wingbeat + subtle dihedral bow while gliding!
  const flapY = sin(wingPhase).mul(spanDist.mul(0.58)).mul(flapEnv);
  const glideBow = spanDist.mul(spanDist.mul(0.18)).mul(float(1.0).sub(flapEnv));
  const tailTrim = clamp(positionLocal.z.negate().sub(0.08).mul(3.0), float(0.0), float(1.0));
  const tailFlutter = sin(uTime.mul(3.8).add(idxF)).mul(0.015).mul(tailTrim);

  mat.positionNode = vec3(
    positionLocal.x,
    positionLocal.y.add(flapY).sub(glideBow).add(tailFlutter),
    positionLocal.z,
  );

  // Vertex-colored sooty-brown plumage with pale chin/throat + gentle sunlit rim
  const baseCol = attribute('color', 'vec3');
  const sunDot = clamp(
    dot(normalize(normalWorld), vec3(sunDirNorm.x, sunDirNorm.y, sunDirNorm.z)).mul(0.5).add(0.5),
    float(0.0),
    float(1.0),
  );
  mat.colorNode = baseCol.mul(mix(float(0.72), float(1.18), sunDot));

  return {
    material: mat,
    setTime: (t: number) => {
      uTime.value = t;
    },
    dispose: () => mat.dispose(),
  };
}

/**
 * Upgrades legacy `CourtyardGround` baked AO map to a clean TSL NodeMaterial
 * (eliminating the legacy GLSL `onBeforeCompile` shader hack).
 */
export function applyLegacyGroundAo(
  mesh: THREE.Mesh,
  groundAoTex: THREE.Texture,
  useNodeMaterials: boolean,
): void {
  mesh.castShadow = false;
  mesh.receiveShadow = true;

  const posAttr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (posAttr) {
    const uv1Arr = new Float32Array(posAttr.count * 2);
    const wp = new THREE.Vector3();
    mesh.updateWorldMatrix(true, false);
    for (let i = 0; i < posAttr.count; i++) {
      wp.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
      uv1Arr[i * 2 + 0] = (wp.x + 11.0) / 22.0;
      uv1Arr[i * 2 + 1] = (-wp.z + 12.98) / 25.96;
    }
    mesh.geometry.setAttribute('uv1', new THREE.BufferAttribute(uv1Arr, 2));
  }

  const srcMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const std = srcMat as THREE.MeshStandardMaterial | undefined;
  if (!std || !std.isMeshStandardMaterial) return;

  if (useNodeMaterials) {
    const nodeMat = new THREE_WEBGPU.MeshStandardNodeMaterial();
    nodeMat.name = `${std.name || 'CourtyardGround'}_TSLAO`;
    nodeMat.map = std.map ?? null;
    nodeMat.normalMap = std.normalMap ?? null;
    nodeMat.roughnessMap = std.roughnessMap ?? null;
    nodeMat.roughness = std.roughness;
    nodeMat.metalness = std.metalness;
    nodeMat.aoMap = groundAoTex;
    nodeMat.aoMapIntensity = 0.95;

    const aoSample = clamp(texture(groundAoTex, uv(1)).r, float(0.0), float(1.0));
    const contactDirt = mix(float(0.72), float(1.0), aoSample);
    const albedo = std.map ? texture(std.map, uv()).rgb : color(std.color);
    nodeMat.colorNode = albedo.mul(contactDirt);

    mesh.material = nodeMat;
    return;
  }

  std.aoMap = groundAoTex;
  std.aoMapIntensity = 0.95;
  std.needsUpdate = true;
}

/**
 * Calibrates character (skin/hair/eyes) and dynamic `PROP_*` materials per Bibel §7 & §8:
 * - Anisotropy upgrade for crisp oblique stone/ground/fabric clarity
 * - Hair alphaTest double-sided
 * - Subtle skin documentary roughness + soft ambient response
 * - Wet cornea eye specular
 */
export function calibrateMaterialSurface(
  mat: THREE.Material,
  anisotropy: number,
): void {
  const std = mat as THREE.MeshStandardMaterial;
  if (!std || !std.isMeshStandardMaterial) return;

  if (std.map) std.map.anisotropy = anisotropy;
  if (std.normalMap) std.normalMap.anisotropy = anisotropy;
  if (std.roughnessMap) std.roughnessMap.anisotropy = anisotropy;
  if (std.aoMap) {
    std.aoMapIntensity = Math.max(0.85, std.aoMapIntensity || 1.0);
  }

  const name = std.name || '';
  if (name.startsWith('Mat_Hair_') || name.toLowerCase().includes('hair')) {
    std.alphaTest = 0.32;
    std.transparent = true;
    std.side = THREE.DoubleSide;
  } else if (name.startsWith('Mat_Skin_') || name.toLowerCase().includes('skin')) {
    std.roughness = Math.max(0.54, Math.min(0.68, std.roughness || 0.6));
    std.envMapIntensity = 0.55;
  } else if (name.includes('Eye') || name.toLowerCase().includes('cornea')) {
    std.roughness = 0.06;
    std.envMapIntensity = 1.35;
  }
}

/** Creates a deterministic radial particle sprite texture (for water droplets & dust/sawdust motes). */
export function createSoftParticleSprite(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.62)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createProceduralRippleBumpTexture(isTrough: boolean): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const cx = isTrough ? size * 0.42 : size * 0.5;
  const cy = isTrough ? size * 0.38 : size * 0.5;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - cx) / size;
      const dy = (y - cy) / size;
      const d = Math.hypot(dx, dy);
      const ring = Math.sin(d * 52) * Math.exp(-d * 3.5);
      const v = Math.floor(THREE.MathUtils.clamp(128 + ring * 95, 0, 255));
      const idx = (y * size + x) * 4;
      img.data[idx + 0] = v;
      img.data[idx + 1] = v;
      img.data[idx + 2] = v;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createProceduralStreamStreakTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#a0a0a0';
  ctx.fillRect(0, 0, 64, 128);
  for (let x = 0; x < 64; x += 6) {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, 'rgba(255,255,255,0.45)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.95)');
    grad.addColorStop(1, 'rgba(255,255,255,0.45)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 3, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
