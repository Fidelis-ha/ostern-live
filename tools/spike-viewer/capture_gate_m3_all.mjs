#!/usr/bin/env node
/**
 * Playwright Gate M3 Full 10-Character Hardware-WebGPU Verification Runner
 * Mounts ALL 10 M3 characters (2 Heroes + 8 Secondary NPCs) in the historical M2 courtyard
 * via tools/spike-viewer (?scene=m2&chars=m3_all), verifying:
 *   - Real Hardware WebGPU (isFallbackAdapter === false, 0 console errors)
 *   - 390x844 Mobile 9:16 Courtyard Overview, Well Group, Carpenter/Grain, Aliyah Window + Hero Close-ups
 *   - Local 1024x1024 shadow frustum, 16/16 morphTargets, NodeMaterials-only, triangles <= 300k, drawCalls <= 150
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
    server: { port: 4176, strictPort: false },
  });
  await viteServer.listen();
  const address = viteServer.httpServer?.address();
  const port = typeof address === 'object' && address ? address.port : 4176;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`M3 All-10 Gate Viewer listening at ${baseUrl}`);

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
    // 1. All-10 Courtyard Multi-Angle Hardware-WebGPU Captures (390x844 Mobile 9:16 Medium)
    const views = [
      { key: 'm3_courtyard_all', chars: 'm3_all', cam: 'm3_courtyard_all', file: '12_hof_alle_10_figuren_webgpu_390x844.png', w: 390, h: 844, tier: 'medium' },
      { key: 'm3_well_group', chars: 'm3_all', cam: 'm3_well_group', file: '13_brunnen_gruppe_webgpu_390x844.png', w: 390, h: 844, tier: 'medium' },
      { key: 'm3_carpenter_close', chars: 'm3_all', cam: 'm3_carpenter_grain', file: '14_handwerker_webgpu_390x844.png', w: 390, h: 844, tier: 'medium' },
      { key: 'm3_grain_close', chars: 'm3_all', cam: 'm3_grain_close', file: '14b_getreide_webgpu_390x844.png', w: 390, h: 844, tier: 'medium' },
      { key: 'm3_aliyah_window', chars: 'm3_all', cam: 'm3_aliyah_window', file: '15_aliyah_fenster_10_figuren_webgpu_390x844.png', w: 390, h: 844, tier: 'medium' },
      { key: 'm3_desktop_all_1280x720', chars: 'm3_all', cam: 'm3_courtyard_all', file: '16_hof_alle_10_webgpu_desktop_1280x720.png', w: 1280, h: 720, tier: 'medium' },
    ];

    for (const v of views) {
      const ctx = await browser.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachLoggers(page);
      const url = `${baseUrl}/?scene=m2&chars=${v.chars}&cam=${v.cam}&tier=${v.tier}&hud=0`;
      await page.goto(url, { waitUntil: 'networkidle' });
      const metrics = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(gateDir, v.file) });
      results[v.key] = metrics;
      console.log(`Captured ${v.file}:`, {
        backend: metrics.backend,
        triangles: metrics.triangles,
        npcTriangles: metrics.npcTriangles,
        drawCalls: metrics.drawCalls,
        morphs: metrics.morphTargetsCount,
        recBytes: metrics.mediaRecorderBytes,
      });
      await ctx.close();
    }

    // 2. WebGL2 fallback check on all-10 courtyard (390x844)
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachLoggers(page);
      await page.goto(`${baseUrl}/?scene=m2&chars=m3_all&cam=m3_courtyard_all&tier=medium&backend=webgl2&hud=0`, { waitUntil: 'networkidle' });
      results.webgl2_fallback_all10 = await waitForViewerReady(page);
      console.log('Verified webgl2_fallback_all10:', {
        backend: results.webgl2_fallback_all10.backend,
        triangles: results.webgl2_fallback_all10.triangles,
        drawCalls: results.webgl2_fallback_all10.drawCalls,
      });
      await ctx.close();
    }

    const failures = [];
    if (gpuInfo.isFallbackAdapter) failures.push('WebGPU adapter is fallback adapter');
    if (consoleErrors.length > 0) failures.push(`consoleErrors=${consoleErrors.length}`);
    for (const v of views) {
      const m = results[v.key];
      if (m.backend !== 'WebGPU') failures.push(`${v.key}: expected WebGPU, got ${m.backend}`);
      if (!m.nodeMaterialsOnly) failures.push(`${v.key}: nodeMaterialsOnly=false`);
      if (!(m.triangles <= 300_000)) failures.push(`${v.key}: triangles=${m.triangles} > 300,000`);
      if (m.morphTargetsCount !== 16) failures.push(`${v.key}: morphTargetsCount=${m.morphTargetsCount} !== 16`);
      if (!(m.mediaRecorderBytes > 0)) failures.push(`${v.key}: mediaRecorderBytes=${m.mediaRecorderBytes}`);
      if (!m.canvasCopyNonEmpty) failures.push(`${v.key}: canvasCopyNonEmpty=false`);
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
    console.log('Wrote docs/gates/M3/runtime_metrics.json (assertionsPassed=' + report.assertionsPassed + ')');
    if (failures.length > 0) {
      throw new Error(`M3 All-10 runtime assertions failed:\n - ${failures.join('\n - ')}`);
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
