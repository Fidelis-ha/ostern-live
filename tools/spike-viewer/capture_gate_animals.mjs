#!/usr/bin/env node
/**
 * Hardware-WebGPU Animal Inspection & Budget Verification Runner
 * Captures close-ups of every active animal (Goat, Donkey, Rock Dove, Laughing Doves,
 * Male/Female Sparrows, Jerusalem Hardun Lizard) + key Aliyah/courtyard framing views.
 * Verifies isFallbackAdapter === false, consoleErrors === 0, nodeMaterialsOnly === true,
 * envTriangles <= 150,000, drawCalls <= 150, and WebGL2 fallback!
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = 'C:/Users/Hope/.gemini/antigravity/brain/9788ce11-96f2-4115-a25e-60c9a75dd793/scratch/webgpu_animals';
fs.mkdirSync(outDir, { recursive: true });

async function waitForViewerReady(page) {
  await page.waitForFunction(
    () => Boolean(window.__spikeMetrics && window.__spikeMetrics.ready === true),
    null,
    { timeout: 60_000 },
  );
  await page.waitForTimeout(450);
  return await page.evaluate(() => window.__spikeMetrics);
}

async function launchHardwareWebGPUBrowser(probeUrl) {
  const commonArgs = [
    '--enable-unsafe-webgpu',
    '--ignore-gpu-blocklist',
    '--enable-gpu',
    '--use-angle=d3d11',
  ];
  for (const attempt of [
    { label: 'chrome-headless-new', channel: 'chrome', headless: true, args: ['--headless=new', ...commonArgs] },
    { label: 'chrome-headed-gpu', channel: 'chrome', headless: false, args: ['--window-position=40,40', ...commonArgs] },
    { label: 'chromium-headed-gpu', channel: undefined, headless: false, args: ['--window-position=40,40', ...commonArgs] },
  ]) {
    try {
      const browser = await chromium.launch({
        ...(attempt.channel ? { channel: attempt.channel } : {}),
        headless: attempt.headless,
        args: attempt.args,
      });
      const probeCtx = await browser.newContext({ viewport: { width: 320, height: 240 } });
      const probePage = await probeCtx.newPage();
      await probePage.goto(probeUrl, { waitUntil: 'domcontentloaded' });
      const gpuInfo = await probePage.evaluate(async () => {
        if (!('gpu' in navigator) || !navigator.gpu) return { ok: false, reason: 'no navigator.gpu' };
        const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) return { ok: false, reason: 'null adapter' };
        const info = adapter.info || (typeof adapter.requestAdapterInfo === 'function' ? await adapter.requestAdapterInfo() : {});
        return {
          ok: true,
          vendor: info.vendor || 'unknown',
          architecture: info.architecture || 'unknown',
          isFallbackAdapter: Boolean(adapter.isFallbackAdapter),
        };
      });
      await probeCtx.close();
      console.log(`WebGPU probe [${attempt.label}]:`, gpuInfo);
      if (gpuInfo.ok && !gpuInfo.isFallbackAdapter) return { browser, launchMode: attempt.label, gpuInfo };
      await browser.close();
    } catch (e) {
      console.warn(`Launch [${attempt.label}] failed:`, String(e));
    }
  }
  throw new Error('Could not acquire real Hardware WebGPU adapter!');
}

async function run() {
  const viteServer = await createServer({
    configFile: path.join(__dirname, 'vite.config.ts'),
    server: { port: 4178, strictPort: false },
  });
  await viteServer.listen();
  const port = viteServer.httpServer.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const { browser, launchMode, gpuInfo } = await launchHardwareWebGPUBrowser(`${baseUrl}/scenes/hof-am-brunnen/lighting.json`);
  const consoleErrors = [];
  const results = {};

  const attachLoggers = (page) => {
    page.on('pageerror', (e) => { console.error('[pageerror]', e); consoleErrors.push(String(e)); });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.error('[console.error]', msg.text());
        consoleErrors.push(msg.text());
      }
    });
  };

  // NOTE: Blender (x, y, z) -> glTF/Three.js (x, z, -y)!
  const captures = [
    { key: 'goat_closeup',    url: `${baseUrl}/?scene=m2&tier=medium&hud=0&pos=-0.75,0.92,-2.65&tgt=-2.05,0.58,-3.65&fov=42`, w: 640, h: 480, file: 'webgpu_01_goat_closeup.png' },
    { key: 'donkey_closeup',  url: `${baseUrl}/?scene=m2&tier=medium&hud=0&pos=-0.35,1.18,7.05&tgt=-1.28,0.88,8.75&fov=44`,   w: 640, h: 480, file: 'webgpu_02_donkey_closeup.png' },
    { key: 'dove_aliyah',     url: `${baseUrl}/?scene=m2&tier=medium&hud=0&pos=3.48,4.46,9.62&tgt=3.85,4.28,9.96&fov=38`,     w: 640, h: 480, file: 'webgpu_03_dove_aliyah.png' },
    { key: 'lizard_hardun',   url: `${baseUrl}/?scene=m2&tier=medium&hud=0&pos=2.84,4.42,9.72&tgt=3.12,4.21,10.02&fov=36`,    w: 640, h: 480, file: 'webgpu_04_lizard_hardun.png' },
    { key: 'sparrow_sill',    url: `${baseUrl}/?scene=m2&tier=medium&hud=0&pos=-2.45,3.96,7.50&tgt=-2.62,3.88,7.12&fov=38`,   w: 640, h: 480, file: 'webgpu_05_sparrow_sill.png' },
    { key: 'sparrow_yard',    url: `${baseUrl}/?scene=m2&tier=medium&hud=0&pos=-1.05,0.38,-0.18&tgt=-1.52,0.06,-0.62&fov=40`, w: 640, h: 480, file: 'webgpu_06_sparrow_yard.png' },
    { key: 'dove_roof',       url: `${baseUrl}/?scene=m2&tier=medium&hud=0&pos=0.05,7.25,-9.75&tgt=-0.42,7.00,-10.44&fov=40`, w: 640, h: 480, file: 'webgpu_07_dove_roof.png' },
    { key: 'interior_start',  url: `${baseUrl}/?scene=m2&cam=CAM_Interior_Start&tier=medium&hud=0`,                           w: 390, h: 844, file: 'webgpu_08_interior_start_9x16.png' },
    { key: 'window_west',     url: `${baseUrl}/?scene=m2&cam=CAM_Interior_Window_West&tier=medium&hud=0`,                     w: 390, h: 844, file: 'webgpu_09_window_west_9x16.png' },
    { key: 'window_wide_hi',  url: `${baseUrl}/?scene=m2&cam=CAM_Interior_Window_Wide&tier=high&hud=0`,                       w: 1280, h: 720, file: 'webgpu_10_window_wide_high.png' },
    { key: 'webgl2_fallback', url: `${baseUrl}/?scene=m2&tier=medium&backend=webgl2&hud=0&pos=-0.75,0.92,-2.65&tgt=-2.05,0.58,-3.65&fov=42`, w: 640, h: 480, file: 'webgl2_fallback_goat.png' },
  ];

  try {
    for (const c of captures) {
      const ctx = await browser.newContext({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachLoggers(page);
      await page.goto(c.url, { waitUntil: 'networkidle' });
      const m = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(outDir, c.file) });
      results[c.key] = m;
      console.log(`Captured ${c.file}:`, { backend: m.backend, envTris: m.envTriangles, draws: m.drawCalls, recBytes: m.mediaRecorderBytes });
      await ctx.close();
    }

    const failures = [];
    if (gpuInfo.isFallbackAdapter) failures.push('Fallback WebGPU adapter');
    if (consoleErrors.length > 0) failures.push(`consoleErrors=${consoleErrors.length}`);
    for (const c of captures) {
      const m = results[c.key];
      if (!m.nodeMaterialsOnly) failures.push(`${c.key}: nodeMaterialsOnly=false`);
      if (!(m.envTriangles <= 150_000)) failures.push(`${c.key}: envTriangles=${m.envTriangles} > 150000`);
      if (!(m.drawCalls <= 150)) failures.push(`${c.key}: drawCalls=${m.drawCalls} > 150`);
      if (!(m.mediaRecorderBytes > 0)) failures.push(`${c.key}: mediaRecorderBytes=${m.mediaRecorderBytes}`);
      if (!m.canvasCopyNonEmpty) failures.push(`${c.key}: canvasCopyNonEmpty=false`);
      if (c.key !== 'webgl2_fallback' && m.backend !== 'WebGPU') failures.push(`${c.key}: expected WebGPU, got ${m.backend}`);
    }

    const report = {
      capturedAt: new Date().toISOString(),
      launchMode,
      webgpuAdapter: gpuInfo,
      consoleErrors,
      assertionsPassed: failures.length === 0,
      assertionFailures: failures,
      runs: results,
    };
    fs.writeFileSync(path.join(outDir, 'runtime_metrics.json'), JSON.stringify(report, null, 2));
    console.log('WROTE runtime_metrics.json; assertionsPassed=' + report.assertionsPassed);
    if (failures.length > 0) console.error('FAILURES:\n- ' + failures.join('\n- '));
  } finally {
    await browser.close();
    await viteServer.close();
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
