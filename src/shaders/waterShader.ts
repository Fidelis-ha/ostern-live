import * as THREE from 'three';

/**
 * Documentary-real clear spring water shader for WaterTrough_Surface & CourtyardWell_Water:
 * - Concentric radially expanding ripples around the SpilledPitcher impact point
 * - Physical Schlick Fresnel sky/stone reflection + dark wet limestone depth tint
 * - Zero exaggerated sci-fi glow; crisp sunlit specular glints only
 */
export function createSpringWaterMaterial(isTrough: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.45, 0.78, 0.42).normalize() },
      uSkyColor: { value: new THREE.Color(0xcfe0ef) },
      uStoneBounce: { value: new THREE.Color(0x9e8c72) },
      uDeepWater: { value: new THREE.Color(isTrough ? 0x1d2b2d : 0x111a1d) },
      uRippleOrigin: { value: new THREE.Vector2(isTrough ? -0.22 : 0.0, isTrough ? -0.34 : 0.0) },
      uRippleStrength: { value: isTrough ? 1.0 : 0.28 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uRippleOrigin;
      uniform float uRippleStrength;
      varying vec3 vWorldPos;
      varying vec2 vLocalXZ;

      void main() {
        vec3 pos = position;
        // Local plane coordinates
        vec2 p = pos.xz;
        float dist = length(p - uRippleOrigin);
        float wave = sin(dist * 34.0 - uTime * 6.8) * exp(-dist * 2.6) * 0.008 * uRippleStrength;
        pos.y += wave;
        vLocalXZ = p;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSkyColor;
      uniform vec3 uStoneBounce;
      uniform vec3 uDeepWater;
      uniform vec2 uRippleOrigin;
      uniform float uRippleStrength;

      varying vec3 vWorldPos;
      varying vec2 vLocalXZ;

      void main() {
        vec2 delta = vLocalXZ - uRippleOrigin;
        float dist = length(delta) + 1e-4;
        vec2 dir = delta / dist;

        // Multi-ring expanding capillary waves + subtle breeze micro-ripples
        float ring1 = cos(dist * 38.0 - uTime * 7.2) * exp(-dist * 2.3);
        float ring2 = cos(dist * 64.0 - uTime * 10.5) * exp(-dist * 3.8) * 0.45;
        float micro = sin(vWorldPos.x * 24.0 + uTime * 1.9) * cos(vWorldPos.z * 27.0 - uTime * 1.5) * 0.08;

        vec2 slope = dir * (ring1 + ring2) * 0.22 * uRippleStrength + vec2(micro, micro * 0.8);
        vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Physical water Fresnel (F0 = 0.02)
        float NdotV = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 5.0);

        vec3 R = reflect(-V, N);
        vec3 envCol = mix(uStoneBounce * 0.65, uSkyColor * 0.95, smoothstep(-0.1, 0.65, R.y));

        // Crisp sun glint on wave crests
        vec3 H = normalize(uSunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 180.0) * 1.65;

        // Subtle white aeration ring right at the impact point
        float impactFoam = smoothstep(0.075, 0.012, dist) * (0.35 + 0.2 * sin(uTime * 19.0)) * uRippleStrength;

        vec3 waterCol = mix(uDeepWater, envCol, clamp(fresnel * 1.35 + 0.12, 0.0, 0.88));
        waterCol += vec3(1.0, 0.97, 0.90) * spec + vec3(0.85, 0.90, 0.92) * impactFoam;

        gl_FragColor = vec4(waterCol, 0.94);
      }
    `,
    transparent: true,
  });
}

/**
 * Animated pouring water stream shader for SpilledWaterStream
 */
export function createPouringStreamMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.45, 0.78, 0.42).normalize() },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float wobble = sin(pos.y * 42.0 + uTime * 22.0) * 0.0025;
        pos.x += wobble;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float rim = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.2);

        // Fast downward laminar streaks
        float streak = 0.72 + 0.28 * sin(vUv.x * 28.0 + sin(vUv.y * 12.0 - uTime * 24.0) * 3.0);
        float flow = 0.8 + 0.2 * sin(vUv.y * 36.0 - uTime * 28.0);

        vec3 H = normalize(uSunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 96.0) * 1.4;

        vec3 col = mix(vec3(0.62, 0.72, 0.76), vec3(0.95, 0.98, 1.0), rim * 0.75 + spec);
        float alpha = clamp(0.48 + rim * 0.35 + (streak * flow - 0.5) * 0.25, 0.35, 0.88);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}
