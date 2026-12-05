import { afterEach, describe, expect, it, vi } from 'vitest';

const webgpuDisposeSpy = vi.fn();
const webgpuInitSpy = vi.fn().mockRejectedValue(new Error('WebGPU adapter lost'));
const webglCtorSpy = vi.fn();

vi.mock('three/webgpu', () => ({
  WebGPURenderer: class MockWebGPURenderer {
    public outputColorSpace = '';
    public toneMapping = 0;
    public toneMappingExposure = 1;
    public shadowMap = { enabled: false, type: 0 };
    public backend = { isWebGPUBackend: false };
    public init = webgpuInitSpy;
    public dispose = webgpuDisposeSpy;
  },
}));

vi.mock('three', async () => {
  const actual = await vi.importActual<typeof import('three')>('three');
  return {
    ...actual,
    WebGLRenderer: class MockWebGLRenderer {
      public outputColorSpace = '';
      public toneMapping = 0;
      public toneMappingExposure = 1;
      public shadowMap = { enabled: false, type: 0 };
      public capabilities = { getMaxAnisotropy: () => 8 };
      public info = { render: { calls: 0, triangles: 0 } };
      public setPixelRatio = vi.fn();
      public setSize = vi.fn();
      public render = vi.fn();
      public dispose = vi.fn();
      constructor(opts: unknown) {
        webglCtorSpy(opts);
      }
    },
  };
});

import { EngineRenderer, shouldPreferWebGLFallback } from '../src/engine/renderer';

afterEach(() => {
  vi.unstubAllGlobals();
  webgpuDisposeSpy.mockClear();
  webgpuInitSpy.mockClear();
  webglCtorSpy.mockClear();
});

describe('shouldPreferWebGLFallback (Review M4)', () => {
  it('honors explicit ?renderer=webgl and ?renderer=webgpu overrides', () => {
    expect(
      shouldPreferWebGLFallback(new URLSearchParams('?renderer=webgl'), {
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0.0.0',
        platform: 'Win32',
        maxTouchPoints: 0,
      }),
    ).toBe(true);

    expect(
      shouldPreferWebGLFallback(new URLSearchParams('?renderer=webgpu'), {
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15',
        platform: 'iPhone',
        maxTouchPoints: 5,
      }),
    ).toBe(false);
  });

  it('prefers classic WebGL fallback on iOS Safari and iPadOS desktop-UA WebKit', () => {
    expect(
      shouldPreferWebGLFallback(new URLSearchParams(''), {
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
        platform: 'iPhone',
        maxTouchPoints: 5,
      }),
    ).toBe(true);

    // iPadOS Safari reports MacIntel + maxTouchPoints > 1
    expect(
      shouldPreferWebGLFallback(new URLSearchParams(''), {
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
        platform: 'MacIntel',
        maxTouchPoints: 5,
      }),
    ).toBe(true);
  });

  it('keeps WebGPURenderer primary on desktop macOS/Windows/Android browsers', () => {
    expect(
      shouldPreferWebGLFallback(new URLSearchParams(''), {
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130.0.0.0',
        platform: 'MacIntel',
        maxTouchPoints: 0,
      }),
    ).toBe(false);

    expect(
      shouldPreferWebGLFallback(new URLSearchParams(''), {
        userAgent:
          'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36',
        platform: 'Linux armv8l',
        maxTouchPoints: 5,
      }),
    ).toBe(false);
  });
});

describe('EngineRenderer WebGPURenderer failed-init disposal (Review M5)', () => {
  it('disposes both failed WebGPURenderer attempts before falling back to classic WebGLRenderer', async () => {
    const fakeGl = {
      RENDERER: 0x1f01,
      getExtension: vi.fn((name: string) =>
        name === 'WEBGL_lose_context' ? { loseContext: vi.fn() } : null,
      ),
      getParameter: vi.fn(() => 'Apple M3 Pro'),
    };
    vi.stubGlobal('document', {
      createElement: vi.fn(() => ({
        getContext: vi.fn(() => fakeGl),
      })),
    });
    vi.stubGlobal('navigator', {
      gpu: {},
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/130.0.0.0',
      platform: 'MacIntel',
      maxTouchPoints: 0,
    });
    vi.stubGlobal('window', {
      location: { search: '' },
    });

    const renderer = new EngineRenderer({
      canvas: {} as HTMLCanvasElement,
    });

    await renderer.init();

    // Both primary WebGPU init and forceWebGL WebGPURenderer init failed -> both disposed cleanly
    expect(webgpuInitSpy).toHaveBeenCalledTimes(2);
    expect(webgpuDisposeSpy).toHaveBeenCalledTimes(2);
    expect(webglCtorSpy).toHaveBeenCalledTimes(1);
    expect(renderer.getBackend()).toBe('WebGL2 (Fallback)');

    renderer.dispose();
  });
});
