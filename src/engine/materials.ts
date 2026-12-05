/**
 * Pure TSL / NodeMaterial Library (Bibel §1, §2, §7, §8, DEC-002, DEC-013)
 *
 * ZERO classical GLSL ShaderMaterial!
 * - When `useNodeMaterials` is true (WebGPURenderer: WebGPU or WebGL2 backend),
 *   all custom shaders are built with `three/tsl` NodeMaterials.
 * - When the explicit classic `WebGLRenderer` escape hatch is active (e.g. `?renderer=webgl`
 *   or software WebGL in headless Chromium), materials use physically-based
 *   `MeshPhysicalMaterial` / `MeshStandardMaterial` / `MeshBasicMaterial` with zero GLSL.
 * - All time-dependent water shaders read from a shared `uTime` uniform updated strictly
 *   from `EngineClock.now()`.
 */

import * as THREE from 'three';
import * as THREE_WEBGPU from 'three/webgpu';
import {
  abs,
  cameraPosition,
  clamp,
  color,
  cos,
  cross,
  dFdx,
  dFdy,
  dot,
  exp,
  float,
  length,
  max,
  mix,
  normalMap,
  normalWorld,
  normalize,
  positionLocal,
  positionWorld,
  pow,
  reflect,
  sin,
  smoothstep,
  texture,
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

/**
 * Neutral bright spring Jerusalem morning sky dome (Konzeptbild.jpg).
 * Pure TSL NodeMaterial on WebGPURenderer; smooth vertex-colored sphere on classic WebGL fallback.
 */
export function createSpringSkyDome(useNodeMaterials: boolean): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(85, 24, 16);

  if (useNodeMaterials) {
    const mat = new THREE_WEBGPU.MeshBasicNodeMaterial();
    mat.side = THREE.BackSide;
    mat.depthWrite = false;

    const dir = positionLocal.normalize();
    const h = clamp(dir.y, float(0.0), float(1.0));
    const horizon = color(0xeae6dc);
    const midSky = color(0xcbdbe9);
    const zenith = color(0x93b2d1);

    const lowBlend = mix(horizon, midSky, smoothstep(float(0.0), float(0.24), h));
    const skyColor = mix(lowBlend, zenith, smoothstep(float(0.24), float(0.85), h));
    mat.colorNode = skyColor;

    const dome = new THREE.Mesh(skyGeo, mat);
    dome.name = 'ENV_SkyDome';
    dome.frustumCulled = false;
    return dome;
  }

  // Non-GLSL vertex-color gradient fallback for classic WebGLRenderer
  const pos = skyGeo.getAttribute('position') as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const cHorizon = new THREE.Color(0xeae6dc);
  const cMid = new THREE.Color(0xcbdbe9);
  const cZenith = new THREE.Color(0x93b2d1);
  const tmp = new THREE.Color();
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const h = THREE.MathUtils.clamp(v.y, 0, 1);
    const t1 = THREE.MathUtils.smoothstep(h, 0.0, 0.24);
    const t2 = THREE.MathUtils.smoothstep(h, 0.24, 0.85);
    tmp.copy(cHorizon).lerp(cMid, t1).lerp(cZenith, t2);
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

/**
 * Documentary spring water surface for `WaterTrough_Surface` & `CourtyardWell_Water`.
 * Combines TSL radial capillary ripples around the pouring pitcher impact, Schlick Fresnel,
 * local baked/captured Reflection Probe (PMREM/CubeMap), and crisp sunlit glints.
 */
export function createWaterSurfaceMaterial(options: {
  isTrough: boolean;
  sunDirection: THREE.Vector3;
  reflectionProbeMap?: THREE.Texture | null;
  useNodeMaterials: boolean;
}): TimeDrivenMaterialHandle {
  const { isTrough, sunDirection, reflectionProbeMap = null, useNodeMaterials } = options;

  if (useNodeMaterials) {
    const uTime = uniform(0.0);
    const uRippleOrigin = uniform(
      new THREE.Vector2(isTrough ? -0.22 : 0.0, isTrough ? -0.34 : 0.0),
    );
    const uRippleStrength = uniform(isTrough ? 1.0 : 0.28);
    const uSunDir = uniform(sunDirection.clone().normalize());

    const mat = new THREE_WEBGPU.MeshPhysicalNodeMaterial();
    mat.transparent = true;
    mat.roughness = 0.06;
    mat.metalness = 0.05;
    mat.ior = 1.333;
    mat.clearcoat = 0.85;
    mat.clearcoatRoughness = 0.05;
    if (reflectionProbeMap) {
      mat.envMap = reflectionProbeMap;
      mat.envMapIntensity = 1.25;
    }

    // Subtle capillary vertex ripples around pitcher splash point
    const pXZ = positionLocal.xz;
    const distV = length(pXZ.sub(uRippleOrigin));
    const waveV = sin(distV.mul(34.0).sub(uTime.mul(6.8)))
      .mul(exp(distV.mul(-2.6)))
      .mul(0.007)
      .mul(uRippleStrength);
    mat.positionNode = positionLocal.add(vec3(0.0, waveV, 0.0));

    // Analytical ripple slope normal + Fresnel sky/limestone reflection + sun glint
    const delta = pXZ.sub(uRippleOrigin);
    const dist = length(delta).add(0.0001);
    const dir = delta.div(dist);

    const ring1 = cos(dist.mul(38.0).sub(uTime.mul(7.2))).mul(exp(dist.mul(-2.3)));
    const ring2 = cos(dist.mul(64.0).sub(uTime.mul(10.5)))
      .mul(exp(dist.mul(-3.8)))
      .mul(0.45);
    const micro = sin(positionWorld.x.mul(24.0).add(uTime.mul(1.9)))
      .mul(cos(positionWorld.z.mul(27.0).sub(uTime.mul(1.5))))
      .mul(0.07);

    const slope = dir
      .mul(ring1.add(ring2))
      .mul(0.22)
      .mul(uRippleStrength)
      .add(vec2(micro, micro.mul(0.8)));

    const waterNormal = normalize(vec3(slope.x.negate(), float(1.0), slope.y.negate()));
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const nDotV = clamp(dot(waterNormal, viewDir), float(0.0), float(1.0));
    const fresnel = float(0.02).add(float(0.98).mul(pow(float(1.0).sub(nDotV), float(5.0))));

    const refl = reflect(viewDir.negate(), waterNormal);
    const skyCol = color(0xcfe0ef);
    const stoneBounce = color(0x9e8c72);
    const deepWater = color(isTrough ? 0x1d2b2d : 0x111a1d);
    const envCol = mix(
      stoneBounce.mul(0.65),
      skyCol.mul(0.95),
      smoothstep(float(-0.1), float(0.65), refl.y),
    );

    const halfVec = normalize(uSunDir.add(viewDir));
    const spec = pow(max(dot(waterNormal, halfVec), float(0.0)), float(160.0)).mul(1.45);
    const impactFoam = smoothstep(float(0.075), float(0.012), dist)
      .mul(float(0.35).add(sin(uTime.mul(19.0)).mul(0.18)))
      .mul(uRippleStrength);

    const baseCol = mix(
      deepWater,
      envCol,
      clamp(fresnel.mul(1.3).add(0.14), float(0.0), float(0.88)),
    );
    const finalCol = baseCol
      .add(vec3(1.0, 0.97, 0.9).mul(spec))
      .add(vec3(0.86, 0.91, 0.93).mul(impactFoam));

    mat.colorNode = finalCol;
    mat.opacityNode = float(0.92);

    return {
      material: mat,
      setTime: (t: number) => {
        uTime.value = t;
      },
      setEnvMap: (env: THREE.Texture | null) => {
        mat.envMap = env;
        mat.envMapIntensity = env ? 1.3 : 0.8;
        mat.needsUpdate = true;
      },
      dispose: () => {
        mat.envMap = null;
        mat.dispose();
      },
    };
  }

  // Non-GLSL physical water fallback for classic WebGLRenderer
  const rippleBump = createProceduralRippleBumpTexture(isTrough);
  const mat = new THREE.MeshPhysicalMaterial({
    color: isTrough ? 0x26393b : 0x182528,
    roughness: 0.07,
    metalness: 0.08,
    ior: 1.333,
    clearcoat: 0.9,
    clearcoatRoughness: 0.06,
    bumpMap: rippleBump,
    bumpScale: isTrough ? 0.018 : 0.008,
    envMap: reflectionProbeMap,
    envMapIntensity: 1.35,
    transparent: true,
    opacity: 0.9,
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
 * Transparent glossy pouring water stream (`SpilledWaterStream`) with animated laminar flow.
 */
export function createWaterStreamMaterial(options: {
  sunDirection: THREE.Vector3;
  reflectionProbeMap?: THREE.Texture | null;
  useNodeMaterials: boolean;
}): TimeDrivenMaterialHandle {
  const { sunDirection, reflectionProbeMap = null, useNodeMaterials } = options;

  if (useNodeMaterials) {
    const uTime = uniform(0.0);
    const uSunDir = uniform(sunDirection.clone().normalize());

    const mat = new THREE_WEBGPU.MeshPhysicalNodeMaterial();
    mat.transparent = true;
    mat.depthWrite = false;
    mat.roughness = 0.04;
    mat.metalness = 0.02;
    mat.ior = 1.333;
    if (reflectionProbeMap) {
      mat.envMap = reflectionProbeMap;
      mat.envMapIntensity = 1.4;
    }

    const wobble = sin(positionLocal.y.mul(42.0).add(uTime.mul(22.0))).mul(0.0025);
    mat.positionNode = positionLocal.add(vec3(wobble, 0.0, 0.0));

    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const nDotV = clamp(abs(dot(normalWorld, viewDir)), float(0.0), float(1.0));
    const rim = pow(float(1.0).sub(nDotV), float(2.2));

    const uv0 = uv();
    const streak = float(0.72).add(
      sin(uv0.x.mul(28.0).add(sin(uv0.y.mul(12.0).sub(uTime.mul(24.0))).mul(3.0))).mul(0.28),
    );
    const flow = float(0.8).add(sin(uv0.y.mul(36.0).sub(uTime.mul(28.0))).mul(0.2));

    const halfVec = normalize(uSunDir.add(viewDir));
    const spec = pow(max(dot(normalWorld, halfVec), float(0.0)), float(96.0)).mul(1.4);

    const base = mix(vec3(0.68, 0.78, 0.82), vec3(0.96, 0.99, 1.0), clamp(rim.mul(0.75).add(spec), float(0.0), float(1.0)));
    const alpha = clamp(
      float(0.42).add(rim.mul(0.36)).add(streak.mul(flow).sub(0.5).mul(0.24)),
      float(0.32),
      float(0.86),
    );

    mat.colorNode = base;
    mat.opacityNode = alpha;

    return {
      material: mat,
      setTime: (t: number) => {
        uTime.value = t;
      },
      setEnvMap: (env: THREE.Texture | null) => {
        mat.envMap = env;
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
    color: 0xe8f5f9,
    roughness: 0.05,
    metalness: 0.04,
    ior: 1.333,
    clearcoat: 1.0,
    alphaMap: streamTex,
    envMap: reflectionProbeMap,
    envMapIntensity: 1.4,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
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
 * Applies baked Cycles lightmaps on UV1 (`TEXCOORD_1`) with TSL screen-space / tangent
 * normal reconstruction on static `ENV_*` meshes (Bibel §7 & Prompt 11 §3).
 */
export function applyStaticEnvLightmap(
  mesh: THREE.Mesh,
  lightmapTex: THREE.Texture,
  lightmapIntensity: number,
  useNodeMaterials: boolean,
): void {
  const srcMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  if (!srcMat) return;

  const std = srcMat as THREE.MeshStandardMaterial;

  // Ensure UV1 exists (copy UV0 as safe fallback if geometry lacks uv1)
  if (!mesh.geometry.getAttribute('uv1') && mesh.geometry.getAttribute('uv')) {
    mesh.geometry.setAttribute('uv1', mesh.geometry.getAttribute('uv'));
  }

  if (useNodeMaterials) {
    const nodeMat = new THREE_WEBGPU.MeshStandardNodeMaterial();
    nodeMat.name = `${std.name || mesh.name}_TSLLightmapped`;
    nodeMat.roughness = std.roughness ?? 0.86;
    nodeMat.metalness = std.metalness ?? 0.0;
    nodeMat.map = std.map ?? null;
    nodeMat.color.copy(std.color ?? new THREE.Color(0xffffff));
    nodeMat.roughnessMap = std.roughnessMap ?? null;
    nodeMat.aoMap = std.aoMap ?? null;
    nodeMat.aoMapIntensity = std.aoMapIntensity ?? 1.0;

    // Sample baked Cycles lightmap strictly from UV1 with scene.json intensity
    const lmSample = texture(lightmapTex, uv(1)).rgb.mul(float(lightmapIntensity));
    nodeMat.lightMap = lightmapTex;
    nodeMat.lightMapIntensity = lightmapIntensity;

    // TSL normal reconstruction:
    // - If a normal map is present, perturb using TSL normalMap()
    // - Otherwise reconstruct crisp geometric normal from screen-space world derivatives (dFdx/dFdy)
    if (std.normalMap) {
      nodeMat.normalNode = normalMap(texture(std.normalMap), vec2(std.normalScale.x, std.normalScale.y));
    } else {
      const reconstructedNormal = normalize(
        cross(dFdx(positionWorld), dFdy(positionWorld)),
      );
      // Blend smoothly with vertex normalWorld for facet-free limestone shading
      nodeMat.normalNode = normalize(mix(normalWorld, reconstructedNormal, float(0.18)));
    }

    // Inject baked bounce contribution subtly via emissiveNode when lightmap is HDR/scaled
    if (lightmapIntensity > 1.0) {
      const baseAlbedo = std.map ? texture(std.map, uv()).rgb : color(std.color ?? new THREE.Color(0xffffff));
      nodeMat.emissiveNode = baseAlbedo.mul(lmSample).mul(float(0.15));
    }

    mesh.material = nodeMat;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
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
      // Matches Blender Cycles AO bake bounds X:[-11.00, 11.00], Z:[-12.98, 12.98]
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

    // Contact dirt darkening in direct sun implemented purely in TSL
    const aoSample = clamp(texture(groundAoTex, uv(1)).r, float(0.0), float(1.0));
    const contactDirt = mix(float(0.74), float(1.0), aoSample);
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
 * - Subtle skin documentary roughness + warm terminator (no heavy real-time SSS)
 * - Wet cornea eye specular (roughness 0.06, envMapIntensity 1.35)
 * - Preserves baked object AO (`aoMap` / glTF `occlusionTexture`) on `PROP_*` & characters.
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
    std.roughness = Math.max(0.55, Math.min(0.68, std.roughness || 0.62));
    std.envMapIntensity = 0.68;
  } else if (name.includes('Eye') || name.toLowerCase().includes('cornea')) {
    std.roughness = 0.06;
    std.envMapIntensity = 1.35;
  }
}

/** Creates a deterministic radial particle sprite texture (for water droplets & sawdust motes). */
export function createSoftParticleSprite(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.65)');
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
