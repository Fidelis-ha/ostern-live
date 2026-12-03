#!/usr/bin/env node
/**
 * Playwright Gate Screenshot & Hardware-WebGPU Verification Runner for M0.5 Korrektur-Spike
 * Captures:
 *   - 02_viewer_mobile_390x844.png (390x844, DPR 2, Courtyard 1.62m eye height + NPC_Messenger, Hardware WebGPU)
 *   - 03_viewer_desktop_1280x720.png (1280x720, DPR 1, Courtyard 1.62m eye height + NPC_Messenger, Hardware WebGPU)
 *   - 04_viewer_head_closeup.png (768x960, DPR 1, NPC_Messenger < 1.0m Close-up, Hardware WebGPU)
 *   - 05_viewer_stream_pip_proof.png (390x844 with HUD + 720x1280 captureStream PiP visible, Hardware WebGPU)
 *   - 04b_viewer_webgl2_fallback.png (390x844 explicit ?backend=webgl2 Fallback check)
 * Writes runtime verification metrics (Hardware WebGPU proof, true drawCalls, reflectionProbe, local shadow frustum,
 * AO materials wired, 16 morph targets, 2D canvas copy, captureStream, mediaRecorderBytes > 0 in EVERY run)
 * to docs/gates/M0.5-korrekturspike/runtime_metrics.json.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const gateDir = path.join(repoRoot, 'docs/gates/M0.5-korrekturspike');
fs.mkdirSync(gateDir, { recursive: true });

async function waitForViewerReady(page) {
  try {
    await page.waitForFunction(
      () => Boolean(window.__spikeMetrics && window.__spikeMetrics.ready === true),
      null,
      { timeout: 35_000 },
    );
  } catch (err) {
    const diag = await page.evaluate(() => ({
      metrics: window.__spikeMetrics || null,
      hudText: document.getElementById('metrics')?.textContent || '',
    }));
    console.error('Viewer readiness timeout diagnostic:', diag);
    throw err;
  }
  await page.waitForTimeout(450);
  return await page.evaluate(() => window.__spikeMetrics);
}

async function launchHardwareWebGPUBrowser(probeUrl) {
  // Windows NVIDIA GTX 1070 supports native Dawn D3D12 WebGPU in Chrome (must probe on secure origin http://127.0.0.1, NOT about:blank!)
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
      // Navigate to a lightweight secure localhost URL so navigator.gpu is exposed!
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
    server: { port: 4173, strictPort: false },
  });
  await viteServer.listen();
  const address = viteServer.httpServer?.address();
  const port = typeof address === 'object' && address ? address.port : 4173;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`Spike Viewer dev server listening at ${baseUrl}`);

  const { browser, launchMode, gpuInfo } = await launchHardwareWebGPUBrowser(`${baseUrl}/scenes/hof-am-brunnen/spike/lighting.json`);
  const consoleErrors = [];
  const results = {};

  try {
    // 1. Mobile 390x844 (clean HUD-free screenshot for Gate comparison + HUD/PiP proof screenshot)
    {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
      });
      const page = await ctx.newPage();
      page.on('pageerror', (err) => { console.error('[pageerror]', err); consoleErrors.push(String(err)); });
      page.on('console', (msg) => {
        if (msg.type() === 'error' || msg.type() === 'warning') console.log(`[console.${msg.type()}]`, msg.text());
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });

      await page.goto(`${baseUrl}/?view=courtyard&tier=medium&hud=0`, { waitUntil: 'networkidle' });
      results.mobile_390x844 = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(gateDir, '02_viewer_mobile_390x844.png') });
      console.log('Captured 02_viewer_mobile_390x844.png:', results.mobile_390x844);

      // HUD + 720x1280 2D Compositing PiP proof!
      await page.goto(`${baseUrl}/?view=courtyard&tier=medium&pip=1`, { waitUntil: 'networkidle' });
      results.stream_pip_proof = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(gateDir, '05_viewer_stream_pip_proof.png') });
      console.log('Captured 05_viewer_stream_pip_proof.png:', results.stream_pip_proof);
      await ctx.close();
    }

    // 2. Desktop 1280x720 (High 2K tier, Hardware WebGPU)
    {
      const ctx = await browser.newContext({
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: 1,
      });
      const page = await ctx.newPage();
      page.on('pageerror', (err) => { console.error('[pageerror]', err); consoleErrors.push(String(err)); });
      page.on('console', (msg) => {
        if (msg.type() === 'error' || msg.type() === 'warning') console.log(`[console.${msg.type()}]`, msg.text());
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      await page.goto(`${baseUrl}/?view=courtyard&tier=high&hud=0`, { waitUntil: 'networkidle' });
      results.desktop_1280x720 = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(gateDir, '03_viewer_desktop_1280x720.png') });
      console.log('Captured 03_viewer_desktop_1280x720.png:', results.desktop_1280x720);
      await ctx.close();
    }

    // 3. Hero Head Close-up (NPC_Messenger Master Option A < 1.0m, High 2K tier, Hardware WebGPU)
    {
      const ctx = await browser.newContext({
        viewport: { width: 768, height: 960 },
        deviceScaleFactor: 1,
      });
      const page = await ctx.newPage();
      page.on('pageerror', (err) => { console.error('[pageerror]', err); consoleErrors.push(String(err)); });
      page.on('console', (msg) => {
        if (msg.type() === 'error' || msg.type() === 'warning') console.log(`[console.${msg.type()}]`, msg.text());
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      await page.goto(`${baseUrl}/?view=closeup&tier=high&hud=0`, { waitUntil: 'networkidle' });
      results.head_closeup = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(gateDir, '04_viewer_head_closeup.png') });
      console.log('Captured 04_viewer_head_closeup.png:', results.head_closeup);
      await ctx.close();
    }

    // 4. Separate Explicit WebGL2 Fallback Verification (?backend=webgl2)
    {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
      });
      const page = await ctx.newPage();
      page.on('pageerror', (err) => { console.error('[pageerror]', err); consoleErrors.push(String(err)); });
      page.on('console', (msg) => {
        if (msg.type() === 'error' || msg.type() === 'warning') console.log(`[console.${msg.type()}]`, msg.text());
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      await page.goto(`${baseUrl}/?view=courtyard&tier=medium&backend=webgl2&hud=0`, { waitUntil: 'networkidle' });
      results.webgl2_fallback_check = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(gateDir, '04b_viewer_webgl2_fallback.png') });
      console.log('Verified explicit WebGL2 fallback:', results.webgl2_fallback_check);
      await ctx.close();
    }

    // Strict M0.5 Gate Assertions:
    const primaryRuns = ['mobile_390x844', 'stream_pip_proof', 'desktop_1280x720', 'head_closeup'];
    const failures = [];
    for (const k of primaryRuns) {
      const m = results[k];
      if (m.backend !== 'WebGPU') failures.push(`${k}: expected backend=WebGPU, got ${m.backend}`);
      if (!(m.drawCalls > 10)) failures.push(`${k}: invalid drawCalls=${m.drawCalls}`);
      if (!(m.mediaRecorderBytes > 0)) failures.push(`${k}: mediaRecorderBytes=${m.mediaRecorderBytes}`);
      if (!m.nodeMaterialsOnly) failures.push(`${k}: nodeMaterialsOnly=false`);
      if (!m.canvasCopyNonEmpty) failures.push(`${k}: canvasCopyNonEmpty=false`);
    }
    const fb = results.webgl2_fallback_check;
    if (fb.backend !== 'WebGL2-Fallback') failures.push(`webgl2_fallback_check: expected WebGL2-Fallback, got ${fb.backend}`);
    if (!(fb.drawCalls > 10)) failures.push(`webgl2_fallback_check: invalid drawCalls=${fb.drawCalls}`);
    if (!(fb.mediaRecorderBytes > 0)) failures.push(`webgl2_fallback_check: mediaRecorderBytes=${fb.mediaRecorderBytes}`);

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
    console.log('Wrote docs/gates/M0.5-korrekturspike/runtime_metrics.json');

    if (consoleErrors.length > 0) {
      console.warn('Console errors observed:', consoleErrors);
    }
    if (failures.length > 0) {
      throw new Error(`M0.5 runtime assertions failed:\n - ${failures.join('\n - ')}`);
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
