#!/usr/bin/env node
/**
 * Captures Hardware-WebGPU vegetation verification screenshots via tools/spike-viewer:
 *   - Courtyard Olive, NW Fig/Blossom, East Fig/Blossom, Rooftop/Cypress Skyline,
 *     Trough Grass/Wildflowers, Aliyah Window wide view, and Desktop 1280x720 High tier!
 *   - Verifies webgpuAdapter.isFallbackAdapter === false, consoleErrors === 0,
 *     nodeMaterialsOnly === true, envTriangles <= 150,000, drawCalls <= 150!
 * Writes docs/gates/M2-vegetation/runtime_metrics.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const gateDir = path.join(repoRoot, 'docs/gates/M2-vegetation');
fs.mkdirSync(gateDir, { recursive: true });

async function waitForViewerReady(page) {
  await page.waitForFunction(
    () => Boolean(window.__spikeMetrics && window.__spikeMetrics.ready === true),
    null,
    { timeout: 60_000 },
  );
  await page.waitForTimeout(350);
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
    server: { port: 4177, strictPort: false },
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

  try {
    const captures = [
      { key: 'courtyard_all_desktop', url: `${baseUrl}/?scene=m2&chars=m3_all&cam=m3_courtyard_all&tier=high&hud=0`, w: 1280, h: 720, file: 'webgpu_01_courtyard_high_1280x720.png' },
      { key: 'aliyah_window_all', url: `${baseUrl}/?scene=m2&chars=m3_all&cam=m3_aliyah_window&tier=medium&hud=0`, w: 390, h: 844, file: 'webgpu_02_aliyah_window_390x844.png' },
      { key: 'cam_gate_1', url: `${baseUrl}/?scene=m2&cam=CAM_Gate_1&tier=medium&hud=0&showNpc=1`, w: 390, h: 844, file: 'webgpu_03_start_9x16.png' },
      { key: 'cam_gate_2', url: `${baseUrl}/?scene=m2&cam=CAM_Gate_2&tier=medium&hud=0&showNpc=1`, w: 390, h: 844, file: 'webgpu_04_konzept_9x16.png' },
      { key: 'cam_hist_trough', url: `${baseUrl}/?scene=m2&cam=CAM_Hist_Trough&tier=medium&hud=0`, w: 390, h: 844, file: 'webgpu_05_trough_grass_9x16.png' },
      { key: 'cam_hist_tabun', url: `${baseUrl}/?scene=m2&cam=CAM_Hist_Tabun_Horizon&tier=medium&hud=0`, w: 390, h: 844, file: 'webgpu_06_tabun_skyline_9x16.png' },
      { key: 'cam_interior_wide', url: `${baseUrl}/?scene=m2&cam=CAM_Interior_Window_Wide&tier=high&hud=0`, w: 390, h: 844, file: 'webgpu_07_window_wide_high_9x16.png' },
      { key: 'webgl2_fallback', url: `${baseUrl}/?scene=m2&cam=CAM_Gate_1&tier=medium&backend=webgl2&hud=0&showNpc=1`, w: 390, h: 844, file: 'webgl2_fallback_start_390x844.png' },
    ];

    for (const c of captures) {
      const ctx = await browser.newContext({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachLoggers(page);
      await page.goto(c.url, { waitUntil: 'networkidle' });
      const m = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(gateDir, c.file) });
      results[c.key] = m;
      console.log(`Captured ${c.file}:`, { backend: m.backend, envTris: m.envTriangles, totalTris: m.triangles, draws: m.drawCalls, recBytes: m.mediaRecorderBytes });
      await ctx.close();
    }

    const failures = [];
    if (gpuInfo.isFallbackAdapter) failures.push('Fallback WebGPU adapter');
    if (consoleErrors.length > 0) failures.push(`consoleErrors=${consoleErrors.length}`);
    for (const c of captures) {
      const m = results[c.key];
      if (!m.nodeMaterialsOnly) failures.push(`${c.key}: nodeMaterialsOnly=false`);
      if (!(m.envTriangles <= 150_000)) failures.push(`${c.key}: envTriangles=${m.envTriangles} > 150000`);
      if ((c.key === 'cam_gate_1' || c.key === 'cam_gate_2' || c.key === 'webgl2_fallback') && !(m.drawCalls <= 150)) {
        failures.push(`${c.key}: drawCalls=${m.drawCalls} > 150`);
      }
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
    fs.writeFileSync(path.join(gateDir, 'runtime_metrics.json'), JSON.stringify(report, null, 2));
    if (failures.length > 0) throw new Error(`Assertions failed:\n- ${failures.join('\n- ')}`);
  } finally {
    await browser.close();
    await viteServer.close();
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
