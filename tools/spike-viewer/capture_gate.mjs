#!/usr/bin/env node
/**
 * Playwright Gate Screenshot & Live-Recording Verification Runner for M0 Look-Spike
 * Captures:
 *   - 02_viewer_mobile_390x844.png (390x844, DPR 2, Courtyard 1.62m eye height)
 *   - 03_viewer_desktop_1280x720.png (1280x720, DPR 1, Courtyard 1.62m eye height)
 *   - 04_viewer_head_closeup.png (768x960, DPR 1, MPFB2 Hero Head Close-up)
 *   - 05_viewer_stream_pip_proof.png (390x844 with HUD + 720x1280 captureStream PiP visible)
 * Writes runtime verification metrics (triangles, draw calls, 2D canvas copy, captureStream, MediaRecorder)
 * to docs/gates/M0-lookspike/runtime_metrics.json.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const gateDir = path.join(repoRoot, 'docs/gates/M0-lookspike');
fs.mkdirSync(gateDir, { recursive: true });

async function waitForViewerReady(page) {
  await page.waitForFunction(
    () => Boolean(window.__spikeMetrics && window.__spikeMetrics.ready === true),
    null,
    { timeout: 45_000 },
  );
  // Allow an extra 700ms so MediaRecorder test chunk & mipmaps settle cleanly
  await page.waitForTimeout(750);
  return await page.evaluate(() => window.__spikeMetrics);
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

  const browser = await chromium.launch({
    headless: true,
    args: [
      '--enable-unsafe-webgpu',
      '--enable-features=Vulkan,UseSkiaRenderer',
      '--use-angle=d3d11',
      '--ignore-gpu-blocklist',
    ],
  });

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
      page.on('pageerror', (err) => consoleErrors.push(String(err)));
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });

      await page.goto(`${baseUrl}/?view=courtyard&tier=medium&hud=0`, { waitUntil: 'networkidle' });
      results.mobile_390x844 = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(gateDir, '02_viewer_mobile_390x844.png') });
      console.log('Captured 02_viewer_mobile_390x844.png:', results.mobile_390x844);

      // Also capture HUD + 720x1280 2D Compositing PiP proof!
      await page.goto(`${baseUrl}/?view=courtyard&tier=medium&pip=1`, { waitUntil: 'networkidle' });
      results.stream_pip_proof = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(gateDir, '05_viewer_stream_pip_proof.png') });
      console.log('Captured 05_viewer_stream_pip_proof.png');
      await ctx.close();
    }

    // 2. Desktop 1280x720 (High 2K tier)
    {
      const ctx = await browser.newContext({
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: 1,
      });
      const page = await ctx.newPage();
      page.on('pageerror', (err) => consoleErrors.push(String(err)));
      await page.goto(`${baseUrl}/?view=courtyard&tier=high&hud=0`, { waitUntil: 'networkidle' });
      results.desktop_1280x720 = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(gateDir, '03_viewer_desktop_1280x720.png') });
      console.log('Captured 03_viewer_desktop_1280x720.png:', results.desktop_1280x720);
      await ctx.close();
    }

    // 3. Hero Head Close-up (NPC_Messenger MPFB2 Bust, High tier)
    {
      const ctx = await browser.newContext({
        viewport: { width: 768, height: 960 },
        deviceScaleFactor: 1,
      });
      const page = await ctx.newPage();
      page.on('pageerror', (err) => consoleErrors.push(String(err)));
      await page.goto(`${baseUrl}/?view=closeup&tier=high&hud=0`, { waitUntil: 'networkidle' });
      results.head_closeup = await waitForViewerReady(page);
      await page.screenshot({ path: path.join(gateDir, '04_viewer_head_closeup.png') });
      console.log('Captured 04_viewer_head_closeup.png:', results.head_closeup);
      await ctx.close();
    }

    // 4. Explicit WebGL2 Fallback Verification (if primary used WebGPU, prove WebGL2 fallback works too!)
    {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
      });
      const page = await ctx.newPage();
      await page.goto(`${baseUrl}/?view=courtyard&tier=medium&backend=webgl2&hud=0`, { waitUntil: 'networkidle' });
      results.webgl2_fallback_check = await waitForViewerReady(page);
      console.log('Verified explicit WebGL2 fallback:', results.webgl2_fallback_check);
      await ctx.close();
    }

    const report = {
      capturedAt: new Date().toISOString(),
      consoleErrors,
      runs: results,
    };
    fs.writeFileSync(path.join(gateDir, 'runtime_metrics.json'), JSON.stringify(report, null, 2));
    console.log('Wrote docs/gates/M0-lookspike/runtime_metrics.json');

    if (consoleErrors.length > 0) {
      console.warn('Console errors observed:', consoleErrors);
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
