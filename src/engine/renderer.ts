/**
 * Encapsulated WebGPU / WebGL2 Renderer (Bibel §2, §6, §7, DEC-002, DEC-013)
 *
 * - Primary: `three/webgpu` `WebGPURenderer` (native WebGPU with automatic WebGL2 backend fallback).
 * - Escape hatch: `forceWebGLRenderer` (URL `?renderer=webgl` or iOS Safari captureStream fallback)
 *   falls back to classic `THREE.WebGLRenderer` cleanly behind the same interface.
 * - Tone mapping: Neutral AgX (`AgXToneMapping`), NO bloom, NO DOF, NO vignette, NO grading.
 * - Reliable Draw-Call & Triangle counter via frustum-culled scene traversal so `?debug=1`
 *   never suffers from WebGPURenderer's `info.render.calls` undercounting bug.
 */

import * as THREE from 'three';
import * as THREE_WEBGPU from 'three/webgpu';

export type ActiveBackend = 'WebGPU' | 'WebGL2 (WebGPURenderer)' | 'WebGL2 (Fallback)';

export interface RenderFrameStats {
  drawCalls: number;
  triangles: number;
  visibleMeshes: number;
  backend: ActiveBackend;
  isWebGPU: boolean;
  isSoftwareGl: boolean;
}

export interface GraphicsSupportCheck {
  supported: boolean;
  hasWebGPU: boolean;
  hasWebGL2: boolean;
  isSoftwareGl: boolean;
  rendererString: string;
  reason?: string;
}

export interface EngineRendererOptions {
  canvas: HTMLCanvasElement;
  forceWebGLRenderer?: boolean;
  preserveDrawingBuffer?: boolean;
  antialias?: boolean;
}

const _frustum = new THREE.Frustum();
const _projScreenMatrix = new THREE.Matrix4();
const _worldSphere = new THREE.Sphere();

/**
 * Probes WebGPU / WebGL2 capabilities and detects software WebGL (SwiftShader/llvmpipe/WARP)
 * from the actual GPU renderer string (never the user agent).
 */
export function checkGraphicsSupport(): GraphicsSupportCheck {
  const hasWebGPU = typeof navigator !== 'undefined' && 'gpu' in navigator;

  if (typeof document === 'undefined') {
    return {
      supported: false,
      hasWebGPU: false,
      hasWebGL2: false,
      isSoftwareGl: true,
      rendererString: 'headless-ssr',
      reason: 'Kein Browser-Kontext verfügbar.',
    };
  }

  let hasWebGL2 = false;
  let isSoftwareGl = false;
  let rendererString = 'Unknown';

  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (gl) {
      hasWebGL2 = true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      rendererString = String(gl.getParameter(param) ?? 'WebGL2');
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererString);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    hasWebGL2 = false;
  }

  const supported = hasWebGPU || hasWebGL2;
  return {
    supported,
    hasWebGPU,
    hasWebGL2,
    isSoftwareGl,
    rendererString,
    reason: supported
      ? undefined
      : 'Dein Browser unterstützt weder WebGPU noch WebGL 2. Bitte aktualisiere deinen Browser oder aktiviere Hardwarebeschleunigung.',
  };
}

/**
 * Reliable visible draw-call & triangle counter independent of WebGPURenderer's
 * `info.render.calls` quirk (which can report 0 or omit sub-passes).
 */
export function countVisibleRenderStats(
  scene: THREE.Scene,
  camera: THREE.Camera,
): { drawCalls: number; triangles: number; visibleMeshes: number } {
  camera.updateMatrixWorld();
  _projScreenMatrix.multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  _frustum.setFromProjectionMatrix(_projScreenMatrix);

  let drawCalls = 0;
  let triangles = 0;
  let visibleMeshes = 0;

  scene.traverseVisible((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh && !(obj as THREE.Points).isPoints && !(obj as THREE.Line).isLine) {
      return;
    }
    const geo = mesh.geometry as THREE.BufferGeometry | undefined;
    if (!geo) return;

    if (mesh.frustumCulled) {
      if (!geo.boundingSphere) {
        geo.computeBoundingSphere();
      }
      if (geo.boundingSphere) {
        _worldSphere.copy(geo.boundingSphere).applyMatrix4(mesh.matrixWorld);
        if (!_frustum.intersectsSphere(_worldSphere)) {
          return;
        }
      }
    }

    visibleMeshes += 1;

    const isInstanced = (mesh as THREE.InstancedMesh).isInstancedMesh;
    const instanceCount = isInstanced ? (mesh as THREE.InstancedMesh).count : 1;
    if (instanceCount <= 0) return;

    const groupCount = geo.groups && geo.groups.length > 0 ? geo.groups.length : 1;
    drawCalls += groupCount;

    if (mesh.isMesh) {
      const index = geo.index;
      const pos = geo.getAttribute('position');
      const rawTris = index
        ? Math.floor(index.count / 3)
        : pos
          ? Math.floor(pos.count / 3)
          : 0;
      triangles += rawTris * instanceCount;
    }
  });

  return { drawCalls, triangles, visibleMeshes };
}

export interface WebGLFallbackProbeEnv {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
}

/**
 * Detects whether iOS / iPadOS Safari WebKit compatibility suggests using the
 * classic WebGLRenderer escape hatch (can also be overridden via `?renderer=webgl|webgpu`).
 *
 * iOS/iPadOS WebKit browsers still suffer from unstable `canvas.captureStream()` /
 * `MediaRecorder` interop on WebGPU canvases, so we prefer classic WebGL2 there unless
 * explicitly overridden with `?renderer=webgpu`.
 */
export function shouldPreferWebGLFallback(
  searchParams?: URLSearchParams,
  env?: WebGLFallbackProbeEnv,
): boolean {
  const params =
    searchParams ??
    (typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null);
  if (params?.get('renderer') === 'webgl') {
    return true;
  }
  if (params?.get('renderer') === 'webgpu') {
    return false;
  }

  const ua = env?.userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const platform = env?.platform ?? (typeof navigator !== 'undefined' ? navigator.platform : '');
  const maxTouchPoints =
    env?.maxTouchPoints ?? (typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0);

  const isIosDevice = /iP(hone|od|ad)/i.test(ua);
  const isIpadOsDesktopUa = platform === 'MacIntel' && maxTouchPoints > 1;
  if (isIosDevice || isIpadOsDesktopUa) {
    return true;
  }

  return false;
}

function safeDisposeRenderer(renderer: { dispose?: () => void } | null | undefined): void {
  if (!renderer || typeof renderer.dispose !== 'function') return;
  try {
    renderer.dispose();
  } catch {
    // Ignore cleanup errors on partially initialized WebGPU renderers
  }
}

export class EngineRenderer {
  public readonly canvas: HTMLCanvasElement;
  public readonly isSoftwareGl: boolean;
  public readonly rendererString: string;

  private webgpuRenderer: THREE_WEBGPU.WebGPURenderer | null = null;
  private webglRenderer: THREE.WebGLRenderer | null = null;
  private backend: ActiveBackend = 'WebGL2 (Fallback)';
  private isWebGPU = false;
  private usesNodeMaterials = false;
  private initialized = false;
  private disposed = false;

  private lastStats: RenderFrameStats = {
    drawCalls: 0,
    triangles: 0,
    visibleMeshes: 0,
    backend: 'WebGL2 (Fallback)',
    isWebGPU: false,
    isSoftwareGl: false,
  };

  constructor(private readonly options: EngineRendererOptions) {
    this.canvas = options.canvas;
    const support = checkGraphicsSupport();
    this.isSoftwareGl = support.isSoftwareGl;
    this.rendererString = support.rendererString;
  }

  public async init(): Promise<void> {
    if (this.initialized || this.disposed) return;
    const support = checkGraphicsSupport();
    if (!support.supported) {
      throw new Error(support.reason ?? 'Kein WebGPU oder WebGL 2 verfügbar.');
    }

    const forceWebGL =
      Boolean(this.options.forceWebGLRenderer) ||
      shouldPreferWebGLFallback();

    // Try WebGPURenderer first (with built-in automatic WebGL2 backend fallback)
    if (!forceWebGL && !this.isSoftwareGl) {
      let wgpu: THREE_WEBGPU.WebGPURenderer | null = null;
      try {
        wgpu = new THREE_WEBGPU.WebGPURenderer({
          canvas: this.canvas,
          antialias: this.options.antialias ?? true,
          powerPreference: 'high-performance',
        });
        await wgpu.init();

        if (this.disposed) {
          safeDisposeRenderer(wgpu);
          return;
        }

        wgpu.outputColorSpace = THREE.SRGBColorSpace;
        // Neutral AgX tone mapping per Bibel §7 (no bloom/DOF/vignette/grading)
        wgpu.toneMapping = THREE.AgXToneMapping;
        wgpu.toneMappingExposure = 1.0;
        wgpu.shadowMap.enabled = true;
        wgpu.shadowMap.type = THREE.PCFSoftShadowMap;

        const backendObj = wgpu.backend as { isWebGPUBackend?: boolean } | undefined;
        this.isWebGPU = Boolean(backendObj?.isWebGPUBackend);
        this.backend = this.isWebGPU ? 'WebGPU' : 'WebGL2 (WebGPURenderer)';
        this.usesNodeMaterials = true;
        this.webgpuRenderer = wgpu;
        this.initialized = true;
        this.lastStats.backend = this.backend;
        this.lastStats.isWebGPU = this.isWebGPU;
        this.lastStats.isSoftwareGl = this.isSoftwareGl;
        return;
      } catch (err) {
        safeDisposeRenderer(wgpu);
        wgpu = null;
        console.warn('[EngineRenderer] WebGPURenderer init failed, falling back to WebGLRenderer:', err);
      }
    }

    if (this.disposed) return;

    // Fallback: WebGPURenderer with forceWebGL OR classic WebGLRenderer
    // On Software WebGL (headless Chromium / SwiftShader) or `?renderer=webgl`,
    // classic WebGLRenderer provides rock-solid WebGL2 stability & captureStream support.
    if (!forceWebGL && !this.isSoftwareGl) {
      let wgpuFallback: THREE_WEBGPU.WebGPURenderer | null = null;
      try {
        wgpuFallback = new THREE_WEBGPU.WebGPURenderer({
          canvas: this.canvas,
          antialias: this.options.antialias ?? true,
          forceWebGL: true,
        });
        await wgpuFallback.init();

        if (this.disposed) {
          safeDisposeRenderer(wgpuFallback);
          return;
        }

        wgpuFallback.outputColorSpace = THREE.SRGBColorSpace;
        wgpuFallback.toneMapping = THREE.AgXToneMapping;
        wgpuFallback.toneMappingExposure = 1.0;
        wgpuFallback.shadowMap.enabled = true;
        wgpuFallback.shadowMap.type = THREE.PCFSoftShadowMap;

        this.isWebGPU = false;
        this.backend = 'WebGL2 (WebGPURenderer)';
        this.usesNodeMaterials = true;
        this.webgpuRenderer = wgpuFallback;
        this.initialized = true;
        this.lastStats.backend = this.backend;
        this.lastStats.isWebGPU = false;
        this.lastStats.isSoftwareGl = this.isSoftwareGl;
        return;
      } catch (err) {
        safeDisposeRenderer(wgpuFallback);
        wgpuFallback = null;
        console.warn('[EngineRenderer] WebGPURenderer forceWebGL failed, using classic WebGLRenderer:', err);
      }
    }

    if (this.disposed) return;

    const gl = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isSoftwareGl && (this.options.antialias ?? true),
      preserveDrawingBuffer: this.options.preserveDrawingBuffer ?? true,
      powerPreference: 'high-performance',
    });
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.AgXToneMapping;
    gl.toneMappingExposure = 1.0;
    gl.shadowMap.enabled = !this.isSoftwareGl;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;

    this.webglRenderer = gl;
    this.isWebGPU = false;
    this.backend = 'WebGL2 (Fallback)';
    this.usesNodeMaterials = false;
    this.initialized = true;
    this.lastStats.backend = this.backend;
    this.lastStats.isWebGPU = false;
    this.lastStats.isSoftwareGl = this.isSoftwareGl;
  }

  public getBackend(): ActiveBackend {
    return this.backend;
  }

  public getIsWebGPU(): boolean {
    return this.isWebGPU;
  }

  public supportsNodeMaterials(): boolean {
    return this.usesNodeMaterials;
  }

  /** Underlying renderer instance for PMREMGenerator / KTX2Loader detection. */
  public getRawRenderer(): THREE.WebGLRenderer | THREE_WEBGPU.WebGPURenderer {
    if (this.webgpuRenderer) return this.webgpuRenderer;
    if (this.webglRenderer) return this.webglRenderer;
    throw new Error('EngineRenderer not initialized.');
  }

  public getMaxAnisotropy(): number {
    if (this.webglRenderer) {
      return Math.min(8, this.webglRenderer.capabilities.getMaxAnisotropy());
    }
    return 8;
  }

  public setPixelRatio(dpr: number): void {
    const clamped = this.isSoftwareGl ? 1.0 : Math.max(0.5, Math.min(2.0, dpr));
    if (this.webgpuRenderer) {
      this.webgpuRenderer.setPixelRatio(clamped);
    } else if (this.webglRenderer) {
      this.webglRenderer.setPixelRatio(clamped);
    }
  }

  public setSize(width: number, height: number, updateStyle = false): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    if (this.webgpuRenderer) {
      this.webgpuRenderer.setSize(w, h, updateStyle);
    } else if (this.webglRenderer) {
      this.webglRenderer.setSize(w, h, updateStyle);
    }
  }

  public setShadowsEnabled(enabled: boolean): void {
    const effective = enabled && !this.isSoftwareGl;
    if (this.webgpuRenderer) {
      this.webgpuRenderer.shadowMap.enabled = effective;
    } else if (this.webglRenderer) {
      this.webglRenderer.shadowMap.enabled = effective;
    }
  }

  public render(scene: THREE.Scene, camera: THREE.Camera, measureStats = false): void {
    if (!this.initialized || this.disposed) return;

    if (this.webgpuRenderer) {
      this.webgpuRenderer.render(scene, camera);
    } else if (this.webglRenderer) {
      this.webglRenderer.render(scene, camera);
    }

    if (measureStats) {
      const counted = countVisibleRenderStats(scene, camera);
      // Cross-check with WebGL info when available; never report 0 when meshes are visible
      const rawCalls = this.webglRenderer?.info.render.calls ?? 0;
      const rawTris = this.webglRenderer?.info.render.triangles ?? 0;
      this.lastStats = {
        drawCalls: Math.max(counted.drawCalls, rawCalls),
        triangles: Math.max(counted.triangles, rawTris),
        visibleMeshes: counted.visibleMeshes,
        backend: this.backend,
        isWebGPU: this.isWebGPU,
        isSoftwareGl: this.isSoftwareGl,
      };
    }
  }

  public getStats(): RenderFrameStats {
    return this.lastStats;
  }

  /**
   * Software-WebGL loop pacing helper (prevents main-thread starvation on SwiftShader/CPU GL).
   */
  public afterDraw(callback: () => void, pauseMs = 80): number {
    if (!this.webglRenderer) {
      return window.setTimeout(callback, pauseMs);
    }
    try {
      const gl = this.webglRenderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          window.setTimeout(callback, pauseMs);
        }
      };
      return window.setTimeout(poll, 5);
    } catch {
      return window.setTimeout(callback, pauseMs);
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.webgpuRenderer?.dispose();
    this.webglRenderer?.dispose();
    this.webgpuRenderer = null;
    this.webglRenderer = null;
  }
}
