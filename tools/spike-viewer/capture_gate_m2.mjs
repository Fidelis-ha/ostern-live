#!/usr/bin/env node
/**
 * Playwright Gate M2 Hardware-WebGPU Screenshot & Runtime Verification Runner
 * Captures all 5 Gate M2 cameras (CAM_Gate_1..5) at 390x844 (Mobile 9:16 Medium 1K tier)
 * using real Hardware WebGPU via tools/spike-viewer (?scene=m2&cam=CAM_Gate_X),
 * plus Desktop 1280x720 (High 2K) and WebGL2-Fallback verification.
 * Writes docs/gates/M2/runtime_metrics.json.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const gateDir = path.join(repoRoot, 'docs/gates/M2');
fs.mkdirSync(gateDir, { recursive: true });

async function waitForViewerReady(page) {
  try {
    await page.waitForFunction(
      () => Boolean(window.__spikeMetrics && window.__spikeMetrics.ready === true),
      null,
      { timeout: 45_000 },
    );
  } catch (err) {
    const diag = await page.evaluate(() => ({
      metrics: window.__spikeMetrics || null,
      hudText: document.getElementById('metrics')?.textContent || '',
    }));
    console.error('Viewer readiness timeout diagnostic:', diag);
    throw err;
  }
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
        try {
          const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
          if (!adapter) return { ok: false, reason: 'requestAdapter returned null' };
          const info = adapter.info || (typeof adapter.requestAdapterInfo === 'function' ? await adapter.requestAdapterInfo() : {});
          return {
            ok: true,
            vendor: info.vendor || 'unknown',
            architecture: info.architecture || 'unknown',
            device: info.device || 'unknown',
            description: info.description || 'unknown',
            isFallbackAdapter: Boolean(adapter.isFallbackAdapter),
          };
        } catch (err) {
          return { ok: false, reason: String(err) };
        }
      });
      await probeCtx.close();
      console.log(`WebGPU probe [${attempt.label}]:`, gpuInfo);
      if (gpuInfo.ok && !gpuInfo.isFallbackAdapter) {
        return { browser, launchMode: attempt.label, gpuInfo };
      }
      await browser.close();
    } catch (err) {
      console.warn(`Launch attempt [${attempt.label}] failed:`, err instanceof Error ? err.message : String(err));
    }
  }
  throw new Error('Could not obtain a real Hardware WebGPU adapter via system Chrome!');
}

async function run() {
  const viteServer = await createServer({
    configFile: path.join(__dirname, 'vite.config.ts'),
    server: { port: 4174, strictPort: false },
  });
  await viteServer.listen();
  const address = viteServer.httpServer?.address();
  const port = typeof address === 'object' && address ? address.port : 4174;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`M2 Gate Viewer dev server listening at ${baseUrl}`);

  const { browser, launchMode, gpuInfo } = await launchHardwareWebGPUBrowser(`${baseUrl}/scenes/hof-am-brunnen/lighting.json`);
  const consoleErrors = [];
  const results = {};

  const attachLoggers = (page) => {
    page.on('pageerror', (err) => { console.error('[pageerror]', err); consoleErrors.push(String(err)); });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.error('[console.error]', msg.text());
        consoleErrors.push(msg.text());
      }
    });
  };

  try {
    // 1. Capture all 5 Gate M2 cameras (CAM_Gate_1..5) at Mobile 390x844 (DPR 2, Medium 1K, Hardware WebGPU!)
    const gateCams = [
      { cam: 'CAM_Gate_1', file: 'webgpu_cam_gate_1_start_390x844.png', extra: '&showNpc=1' },
      { cam: 'CAM_Gate_2', file: 'webgpu_cam_gate_2_konzept_390x844.png', extra: '&showNpc=1' },
      { cam: 'CAM_Gate_3', file: 'webgpu_cam_gate_3_well_east_390x844.png', extra: '' },
      { cam: 'CAM_Gate_4', file: 'webgpu_cam_gate_4_west_amphorae_390x844.png', extra: '' },
      { cam: 'CAM_Gate_5', file: 'webgpu_cam_gate_5_reverse_south_390x844.png', extra: '' },
    ];

    for (const g of gateCams) {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
      });
      const page = await ctx.newPage();
      attachLoggers(page);
      const url = `${baseUrl}/?scene=m2&cam=${g.cam}&tier=medium&hud=0${g.extra}`;
      await page.goto(url, { waitUntil: 'networkidle' });
      const metrics = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(gateDir, g.file) });
      results[g.cam] = metrics;
      console.log(`Captured ${g.file}:`, {
        backend: metrics.backend,
        tier: metrics.tier,
        envTriangles: metrics.envTriangles,
        drawCalls: metrics.drawCalls,
        aoMats: metrics.aoMaterialsWired,
        recBytes: metrics.mediaRecorderBytes,
      });
      await ctx.close();
    }

    // 2. Desktop 1280x720 High 2K check on CAM_Gate_2
    {
      const ctx = await browser.newContext({
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: 1,
      });
      const page = await ctx.newPage();
      attachLoggers(page);
      await page.goto(`${baseUrl}/?scene=m2&cam=CAM_Gate_2&tier=high&hud=0&showNpc=1`, { waitUntil: 'networkidle' });
      results.desktop_1280x720_high = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(gateDir, 'webgpu_desktop_1280x720_high.png') });
      console.log('Captured webgpu_desktop_1280x720_high.png:', {
        backend: results.desktop_1280x720_high.backend,
        drawCalls: results.desktop_1280x720_high.drawCalls,
      });
      await ctx.close();
    }

    // 3. Explicit WebGL2 fallback check on CAM_Gate_1 (390x844)
    {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
      });
      const page = await ctx.newPage();
      attachLoggers(page);
      await page.goto(`${baseUrl}/?scene=m2&cam=CAM_Gate_1&tier=medium&backend=webgl2&hud=0&showNpc=1`, { waitUntil: 'networkidle' });
      results.webgl2_fallback_check = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(gateDir, 'webgl2_fallback_cam_gate_1_390x844.png') });
      await ctx.close();
    }

    const failures = [];
    for (const g of gateCams) {
      const m = results[g.cam];
      if (m.backend !== 'WebGPU') failures.push(`${g.cam}: expected WebGPU, got ${m.backend}`);
      if (!m.nodeMaterialsOnly) failures.push(`${g.cam}: nodeMaterialsOnly=false`);
      if (!(m.drawCalls > 10 && m.drawCalls <= 150)) failures.push(`${g.cam}: drawCalls=${m.drawCalls} out of budget (<=150)`);
      if (!(m.envTriangles <= 150_000)) failures.push(`${g.cam}: envTriangles=${m.envTriangles} > 150,000`);
      if (!(m.mediaRecorderBytes > 0)) failures.push(`${g.cam}: mediaRecorderBytes=${m.mediaRecorderBytes}`);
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
    console.log('Wrote docs/gates/M2/runtime_metrics.json');
    if (failures.length > 0) {
      throw new Error(`M2 runtime assertions failed:\n - ${failures.join('\n - ')}`);
    }
  } finally {
    await browser.close();
    await viteServer.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
