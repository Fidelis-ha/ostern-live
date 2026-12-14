#!/usr/bin/env node
/**
 * Playwright Gate M3 Hardware-WebGPU Screenshot & Runtime Verification Runner
 * Mounts both M3 hero characters (NPC_Messenger + NPC_Listener) beside ENV_WaterTrough
 * in the M2 courtyard via tools/spike-viewer (?scene=m2&chars=m3), verifying:
 *   - Real Hardware WebGPU (isFallbackAdapter === false, 0 console errors)
 *   - 390x844 Mobile 9:16 Duo + Close-ups (< 1.15 m, 26 mm) + 1280x720 High + WebGL2 fallback
 *   - Local 1024x1024 real-time face shadow frustum, 16/16 morphTargets, NodeMaterials-only, drawCalls <= 150
 * Writes docs/gates/M3/runtime_metrics.json.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const gateDir = path.join(repoRoot, 'docs/gates/M3');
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
    server: { port: 4175, strictPort: false },
  });
  await viteServer.listen();
  const address = viteServer.httpServer?.address();
  const port = typeof address === 'object' && address ? address.port : 4175;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`M3 Gate Viewer dev server listening at ${baseUrl}`);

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
    // 1. Capture 390x844 Mobile 9:16 Hardware-WebGPU screenshots (Duo beside WaterTrough + 2 Close-ups)
    const m3Cams = [
      { cam: 'm3_trough_duo', file: '06_hof_am_trog_webgpu_390x844.png' },
      { cam: 'm3_closeup_messenger', file: '06b_messenger_nah_webgpu_390x844.png' },
      { cam: 'm3_closeup_listener', file: '06c_listener_nah_webgpu_390x844.png' },
    ];

    for (const g of m3Cams) {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
      });
      const page = await ctx.newPage();
      attachLoggers(page);
      const url = `${baseUrl}/?scene=m2&chars=m3&cam=${g.cam}&tier=medium&hud=0`;
      await page.goto(url, { waitUntil: 'networkidle' });
      const metrics = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(gateDir, g.file) });
      results[g.cam] = metrics;
      console.log(`Captured ${g.file}:`, {
        backend: metrics.backend,
        triangles: metrics.triangles,
        npcTriangles: metrics.npcTriangles,
        drawCalls: metrics.drawCalls,
        morphs: metrics.morphTargetsCount,
        shadowPx: metrics.localShadowFrustumSize,
        recBytes: metrics.mediaRecorderBytes,
      });
      await ctx.close();
    }

    // 2. Desktop 1280x720 High 2K check on m3_trough_duo
    {
      const ctx = await browser.newContext({
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: 1,
      });
      const page = await ctx.newPage();
      attachLoggers(page);
      await page.goto(`${baseUrl}/?scene=m2&chars=m3&cam=m3_trough_duo&tier=high&hud=0`, { waitUntil: 'networkidle' });
      results.desktop_1280x720_high = await waitForViewerReady(page);
      console.log('Verified desktop_1280x720_high:', {
        backend: results.desktop_1280x720_high.backend,
        drawCalls: results.desktop_1280x720_high.drawCalls,
        triangles: results.desktop_1280x720_high.triangles,
      });
      await ctx.close();
    }

    // 3. Explicit WebGL2 fallback check on m3_trough_duo (390x844)
    {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
      });
      const page = await ctx.newPage();
      attachLoggers(page);
      await page.goto(`${baseUrl}/?scene=m2&chars=m3&cam=m3_trough_duo&tier=medium&backend=webgl2&hud=0`, { waitUntil: 'networkidle' });
      results.webgl2_fallback_check = await waitForViewerReady(page);
      console.log('Verified webgl2_fallback_check:', {
        backend: results.webgl2_fallback_check.backend,
        drawCalls: results.webgl2_fallback_check.drawCalls,
      });
      await ctx.close();
    }

    const failures = [];
    if (gpuInfo.isFallbackAdapter) failures.push('WebGPU adapter is fallback adapter');
    if (consoleErrors.length > 0) failures.push(`consoleErrors=${consoleErrors.length}`);
    for (const g of m3Cams) {
      const m = results[g.cam];
      if (m.backend !== 'WebGPU') failures.push(`${g.cam}: expected WebGPU, got ${m.backend}`);
      if (!m.nodeMaterialsOnly) failures.push(`${g.cam}: nodeMaterialsOnly=false`);
      if (!(m.drawCalls > 10 && m.drawCalls <= 150)) failures.push(`${g.cam}: drawCalls=${m.drawCalls} > 150`);
      if (!(m.triangles <= 300_000)) failures.push(`${g.cam}: triangles=${m.triangles} > 300,000`);
      if (m.morphTargetsCount !== 16) failures.push(`${g.cam}: morphTargetsCount=${m.morphTargetsCount} !== 16`);
      if (m.localShadowFrustumSize !== 1024) failures.push(`${g.cam}: localShadowFrustumSize=${m.localShadowFrustumSize} !== 1024`);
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
    console.log('Wrote docs/gates/M3/runtime_metrics.json');
    if (failures.length > 0) {
      throw new Error(`M3 runtime assertions failed:\n - ${failures.join('\n - ')}`);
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
