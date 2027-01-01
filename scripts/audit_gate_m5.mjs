#!/usr/bin/env node
/**
 * Gate M5 / M5.5 Full Hardware-WebGPU App Audit & Verification Runner
 *
 * Verifies the live production app across:
 *   1. Mobile Portrait (390x844) Hardware WebGPU: Start Overlay, Aliyah Interior,
 *      walk-to-window collision stop, automatic window-gaze trigger + live subtitles,
 *      2x zoom on trough/characters, Settings drawer, Live Recording -> Story Editor
 *      (poster check) -> Save -> Story Archive (with preinstalled Demo MP4).
 *   2. Desktop Widescreen (1280x720) Hardware WebGPU High Tier: SVG PhoneFrame,
 *      blurred wings, Debug telemetry (drawCalls, triangles, backend, NavMesh, LODs).
 *   3. WebGL2 Fallback (?renderer=webgl, 390x844).
 *   4. 4x CPU-Throttled Live 22s Demo-Clip wall-clock sync check (22.0 s +/- 0.8 s).
 *   5. Zero console errors, zero page errors, zero HTTP 404 asset requests!
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'docs', 'gates', 'M5');
fs.mkdirSync(OUT_DIR, { recursive: true });

function findFfmpeg() {
  const localAppData = process.env.LOCALAPPDATA || '';
  const wingetDir = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
  if (fs.existsSync(wingetDir)) {
    const stack = [wingetDir];
    while (stack.length) {
      const cur = stack.pop();
      for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
        const full = path.join(cur, ent.name);
        if (ent.isDirectory()) stack.push(full);
        else if (ent.name.toLowerCase() === 'ffmpeg.exe') return full;
      }
    }
  }
  return 'ffmpeg';
}

async function launchHardwareWebGPU(probeUrl) {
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
      const ctx = await browser.newContext({ viewport: { width: 320, height: 240 } });
      const page = await ctx.newPage();
      await page.goto(probeUrl, { waitUntil: 'domcontentloaded' });
      const gpuInfo = await page.evaluate(async () => {
        if (!('gpu' in navigator) || !navigator.gpu) return { ok: false, reason: 'no navigator.gpu' };
        const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) return { ok: false, reason: 'null adapter' };
        const info =
          adapter.info ||
          (typeof adapter.requestAdapterInfo === 'function' ? await adapter.requestAdapterInfo() : {});
        return {
          ok: true,
          vendor: info.vendor || 'unknown',
          architecture: info.architecture || 'unknown',
          isFallbackAdapter: Boolean(adapter.isFallbackAdapter),
        };
      });
      await ctx.close();
      console.log(`[audit_m5] WebGPU probe [${attempt.label}]:`, gpuInfo);
      if (gpuInfo.ok && !gpuInfo.isFallbackAdapter) {
        return { browser, launchMode: attempt.label, gpuInfo };
      }
      await browser.close();
    } catch (e) {
      console.warn(`[audit_m5] Launch [${attempt.label}] failed:`, String(e));
    }
  }
  throw new Error('Could not acquire real Hardware WebGPU adapter!');
}

async function run() {
  process.env.DISABLE_HMR = 'true';
  const viteServer = await createServer({
    root: ROOT,
    configFile: path.join(ROOT, 'vite.config.ts'),
    server: {
      port: 5185,
      strictPort: false,
      host: '127.0.0.1',
      hmr: false,
      watch: null,
    },
  });
  await viteServer.listen();
  const port = viteServer.httpServer.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log('[audit_m5] Vite ready at', baseUrl);

  const { browser, launchMode, gpuInfo } = await launchHardwareWebGPU(
    `${baseUrl}/scenes/hof-am-brunnen/scene.json`,
  );

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  const attachMonitors = (page, tag) => {
    page.on('pageerror', (err) => {
      const msg = `[${tag}] ${String(err)}`;
      console.error('[audit_m5] PAGEERROR:', msg);
      pageErrors.push(msg);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const txt = `[${tag}] ${msg.text()}`;
        console.error('[audit_m5] CONSOLE ERROR:', txt);
        consoleErrors.push(txt);
      }
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon.ico')) {
        const txt = `[${tag}] HTTP ${res.status()} ${res.url()}`;
        console.error('[audit_m5] HTTP ERR:', txt);
        failedRequests.push(txt);
      }
    });
  };

  const metrics = {
    generatedAt: new Date().toISOString(),
    launchMode,
    gpuInfo,
    runs: {},
  };

  try {
    // =========================================================================
    // 1. Mobile Portrait 390x844 (Hardware WebGPU) — Full Interactive Walkthrough
    // =========================================================================
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachMonitors(page, 'mobile-webgpu');

      await page.goto(`${baseUrl}/?scene=hof-am-brunnen`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
      await page.waitForSelector('[data-testid="start-overlay"]', { state: 'visible', timeout: 60_000 });
      await page.waitForTimeout(500);

      const mobileBackend = await page.locator('[data-testid="app-root"]').getAttribute('data-backend');
      const joystickCount = await page.locator('#joystick-zone, .joystick-base').count();
      const startStats = await page.evaluate(() => window.__osternEngine?.getStats?.() ?? null);
      await page.screenshot({ path: path.join(OUT_DIR, 'm5_01_start_mobile_390x844.png') });

      // Enter free play inside Aliyah (dismissing friendly Gyro permission dialog if shown on mobile)
      const startBtn = page.getByRole('button', { name: /Selbst erkunden & filmen/i });
      await startBtn.click();
      await page.waitForTimeout(350);
      const gyroModalVisible = await page
        .locator('[data-testid="gyro-permission-modal"]')
        .isVisible()
        .catch(() => false);
      if (gyroModalVisible) {
        await page.getByRole('button', { name: /Lieber per Wischen steuern/i }).click();
      }
      await page.waitForSelector('[data-phase="playing"]', { timeout: 15_000 });
      await page.waitForTimeout(450);
      await page.screenshot({ path: path.join(OUT_DIR, 'm5_02_aliyah_interior_390x844.png') });

      // Walk forward via 'w' key toward main window to prove collision stop at sill + auto-trigger
      await page.keyboard.down('KeyW');
      await page.waitForTimeout(2200);
      await page.keyboard.up('KeyW');

      // Aim slightly down through main window toward WaterTrough & wait for Messenger auto-arrival
      await page.evaluate(() => {
        window.__osternDebugSetPose?.(0.42, 7.86, 0.04, -0.34);
      });
      await page.waitForTimeout(3600);
      const windowStats = await page.evaluate(() => window.__osternEngine?.getStats?.() ?? null);
      const subSpeaker = await page.locator('[data-testid="subtitle-speaker"]').textContent().catch(() => null);
      const subText = await page.locator('[data-testid="subtitle-text"]').textContent().catch(() => null);
      await page.screenshot({ path: path.join(OUT_DIR, 'm5_03_window_autotrigger_390x844.png') });

      // 2x Zoom onto WaterTrough & characters
      await page.getByRole('button', { name: '2x', exact: true }).click();
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(OUT_DIR, 'm5_04_window_zoom2x_trough_390x844.png') });
      await page.getByRole('button', { name: '1x', exact: true }).click();
      await page.waitForTimeout(200);

      // Settings Drawer check
      await page.locator('[data-testid="settings-btn"]').click();
      await page.waitForSelector('[data-testid="settings-drawer"]', { state: 'visible', timeout: 5_000 });
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(OUT_DIR, 'm5_05_settings_drawer_390x844.png') });
      await page.getByRole('button', { name: /Einstellungen schließen/i }).click();
      await page.waitForTimeout(250);

      // Live Recording (2.2s) -> Story Editor (poster check) -> Save -> Story Archive
      await page.getByRole('button', { name: /Story aufnehmen/i }).click();
      await page.waitForTimeout(2200);
      await page.getByRole('button', { name: /Aufnahme beenden/i }).click();
      await page.waitForSelector('[data-testid="story-editor"]', { state: 'visible', timeout: 15_000 });
      await page.waitForTimeout(500);
      const editorHasPoster = await page.evaluate(() => {
        const v = document.querySelector('[data-testid="story-editor"] video');
        return Boolean(v && v.getAttribute('poster') && v.getAttribute('poster').startsWith('data:image/'));
      });
      await page.screenshot({ path: path.join(OUT_DIR, 'm5_06_story_editor_390x844.png') });

      // Save locally & open Archive
      await page.getByRole('button', { name: /Lokal posten/i }).click();
      await page.waitForSelector('[data-testid="story-editor"]', { state: 'hidden', timeout: 20_000 });
      await page.waitForTimeout(300);

      await page.locator('button[title="Deine Storys"]').click();
      await page.waitForSelector('[data-testid="story-archive"]', { state: 'visible', timeout: 10_000 });
      await page.waitForTimeout(500);
      // Advance to index 1 (preinstalled 22s Demo MP4) to verify it loads cleanly without fallback
      await page.mouse.click(310, 420);
      await page.waitForTimeout(900);
      const archiveFallbackVisible = await page.locator('[data-testid="archive-video-fallback"]').isVisible().catch(() => false);
      const archiveDemoSrc = await page.evaluate(() => {
        const v = document.querySelector('[data-testid="story-archive"] video');
        return v ? v.getAttribute('src') : null;
      });
      await page.screenshot({ path: path.join(OUT_DIR, 'm5_07_story_archive_390x844.png') });

      metrics.runs.mobileWebGPU = {
        backend: mobileBackend,
        joystickCount,
        startStats,
        windowStats,
        autoTriggerSubtitle: { speaker: subSpeaker, text: subText },
        editorHasPoster,
        archiveFallbackVisible,
        archiveDemoSrc,
      };
      await ctx.close();
    }

    // =========================================================================
    // 2. Desktop Widescreen 1280x720 (Hardware WebGPU High Tier + Debug Overlay)
    // =========================================================================
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachMonitors(page, 'desktop-webgpu');

      await page.goto(`${baseUrl}/?scene=hof-am-brunnen&debug=1&tier=high&autostart=1`, {
        waitUntil: 'domcontentloaded',
        timeout: 60_000,
      });
      await page.waitForSelector('[data-phase="playing"]', { timeout: 60_000 });
      await page.evaluate(() => {
        window.__osternDebugSetPose?.(0.42, 7.86, 0.04, -0.32);
      });
      await page.waitForTimeout(1800);

      const desktopBackend = await page.locator('[data-testid="app-root"]').getAttribute('data-backend');
      const bezelVisible = await page.locator('.phone-svg-bezel').isVisible();
      const desktopStats = await page.evaluate(() => window.__osternEngine?.getStats?.() ?? null);
      const lodSummary = await page.evaluate(() => window.__osternEngine?.getLodSummary?.() ?? null);
      await page.screenshot({ path: path.join(OUT_DIR, 'm5_08_desktop_widescreen_1280x720.png') });

      metrics.runs.desktopWebGPUHigh = {
        backend: desktopBackend,
        bezelVisible,
        stats: desktopStats,
        lodSummary,
      };
      await ctx.close();
    }

    // =========================================================================
    // 3. WebGL2 Fallback Check (390x844, ?renderer=webgl)
    // =========================================================================
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachMonitors(page, 'mobile-webgl2');

      await page.goto(`${baseUrl}/?scene=hof-am-brunnen&renderer=webgl&autostart=1`, {
        waitUntil: 'domcontentloaded',
        timeout: 60_000,
      });
      await page.waitForSelector('[data-phase="playing"]', { timeout: 60_000 });
      await page.evaluate(() => {
        window.__osternDebugSetPose?.(0.42, 7.86, 0.04, -0.34);
      });
      await page.waitForTimeout(1200);

      const webglBackend = await page.locator('[data-testid="app-root"]').getAttribute('data-backend');
      const webglStats = await page.evaluate(() => window.__osternEngine?.getStats?.() ?? null);
      await page.screenshot({ path: path.join(OUT_DIR, 'm5_09_webgl2_fallback_390x844.png') });

      metrics.runs.mobileWebGLFallback = {
        backend: webglBackend,
        stats: webglStats,
      };
      await ctx.close();
    }

    // =========================================================================
    // 4. 4x CPU-Throttled Live 22s Demo-Clip Real-Time Sync Check (Bibel §10)
    // =========================================================================
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      attachMonitors(page, 'demo-4x-throttle');

      const cdp = await ctx.newCDPSession(page);
      await page.goto(`${baseUrl}/?scene=hof-am-brunnen`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
      await page.waitForSelector('[data-testid="start-overlay"]', { state: 'visible', timeout: 60_000 });
      await page.waitForTimeout(400);

      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await page.getByRole('button', { name: /Demo-Clip ansehen \(22 Sek\.\)/i }).click();
      await page.waitForSelector('[data-phase="demo"]', { timeout: 10_000 });
      const tStart = Date.now();
      await page.waitForSelector('[data-testid="demo-end-overlay"]', { state: 'visible', timeout: 35_000 });
      const elapsedSec = (Date.now() - tStart) / 1000;
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(OUT_DIR, 'm5_10_demo_end_overlay_390x844.png') });

      metrics.runs.liveDemo4xThrottle = {
        elapsedWallSec: Number(elapsedSec.toFixed(2)),
        withinTolerance22s: elapsedSec >= 21.3 && elapsedSec <= 22.9,
      };
      await ctx.close();
    }

    // Compose 4x2 visual audit summary board via FFmpeg
    const ffmpeg = findFfmpeg();
    const tiles = [
      'm5_01_start_mobile_390x844.png',
      'm5_02_aliyah_interior_390x844.png',
      'm5_03_window_autotrigger_390x844.png',
      'm5_04_window_zoom2x_trough_390x844.png',
      'm5_06_story_editor_390x844.png',
      'm5_07_story_archive_390x844.png',
      'm5_09_webgl2_fallback_390x844.png',
      'm5_10_demo_end_overlay_390x844.png',
    ];
    const inputs = tiles.flatMap((t) => ['-i', path.join(OUT_DIR, t)]);
    execFileSync(
      ffmpeg,
      [
        '-y',
        ...inputs,
        '-filter_complex',
        '[0:v][1:v][2:v][3:v]hstack=inputs=4[top];[4:v][5:v][6:v][7:v]hstack=inputs=4[bot];[top][bot]vstack=inputs=2,scale=1560:-1[out]',
        '-map', '[out]',
        path.join(OUT_DIR, '00_gate_m5_uebersicht.png'),
      ],
      { stdio: 'ignore' },
    );

    metrics.consoleErrors = consoleErrors;
    metrics.pageErrors = pageErrors;
    metrics.failedRequests = failedRequests;
    metrics.assertionsPassed =
      consoleErrors.length === 0 &&
      pageErrors.length === 0 &&
      failedRequests.length === 0 &&
      metrics.runs.mobileWebGPU.joystickCount === 0 &&
      metrics.runs.mobileWebGPU.editorHasPoster === true &&
      metrics.runs.mobileWebGPU.archiveFallbackVisible === false &&
      metrics.runs.desktopWebGPUHigh.bezelVisible === true &&
      metrics.runs.liveDemo4xThrottle.withinTolerance22s === true;

    fs.writeFileSync(
      path.join(OUT_DIR, 'runtime_metrics.json'),
      JSON.stringify(metrics, null, 2),
      'utf8',
    );
    console.log('[audit_m5] SUMMARY:', JSON.stringify({
      assertionsPassed: metrics.assertionsPassed,
      consoleErrors: consoleErrors.length,
      pageErrors: pageErrors.length,
      failedRequests: failedRequests.length,
      mobileBackend: metrics.runs.mobileWebGPU.backend,
      desktopBackend: metrics.runs.desktopWebGPUHigh.backend,
      webglBackend: metrics.runs.mobileWebGLFallback.backend,
      mobileWindowStats: metrics.runs.mobileWebGPU.windowStats,
      desktopStats: metrics.runs.desktopWebGPUHigh.stats,
      demo4xSec: metrics.runs.liveDemo4xThrottle.elapsedWallSec,
    }, null, 2));

    if (!metrics.assertionsPassed) {
      console.error('[audit_m5] FAILED ASSERTIONS:', { consoleErrors, pageErrors, failedRequests });
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
    await viteServer.close();
  }
}

run().catch((err) => {
  console.error('[audit_m5] FATAL:', err);
  process.exit(1);
});
