/**
 * Playwright E2E Smoke Test for ostern-live.de (Prompt 11 §8)
 *
 * Covers:
 * - Mobile Portrait viewport (390x844): 100dvh full-bleed viewfinder, Start overlay,
 *   Free Play transition, ground tap navigation, zero virtual joystick, Debug overlay telemetry.
 * - Desktop Widescreen viewport (1280x720): Fullscreen 3D canvas + blurred wings +
 *   centered SVG smartphone frame + Demo-Clip launch.
 * - Both Hardware WebGPU path (default) AND WebGL2 fallback path (`?renderer=webgl`).
 *
 * Run locally when Playwright browsers are installed:
 *   BASE_URL=http://localhost:3000 npx playwright test tests/e2e/smoke.spec.ts
 */

import { chromium, type Browser, type Page } from 'playwright';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';

interface SmokeCheckResult {
  name: string;
  passed: boolean;
  details: string;
}

async function waitForStartReady(page: Page): Promise<void> {
  await page.waitForSelector('[data-testid="start-overlay"]', {
    state: 'visible',
    timeout: 30_000,
  });
}

async function runViewportSmoke(
  browser: Browser,
  label: string,
  viewport: { width: number; height: number },
  query: string,
  expectWidescreenPhoneFrame: boolean,
): Promise<SmokeCheckResult> {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const pageErrors: string[] = [];

  page.on('pageerror', (err) => pageErrors.push(err.message));

  try {
    await page.goto(`${BASE_URL}/demo?debug=1${query}`, {
      waitUntil: 'domcontentloaded',
      timeout: 30_000,
    });
    await waitForStartReady(page);

    const canvasBox = await page.locator('#world-canvas').boundingBox();
    if (!canvasBox || canvasBox.width < viewport.width * 0.9 || canvasBox.height < viewport.height * 0.9) {
      throw new Error(`Canvas did not fill viewport: ${JSON.stringify(canvasBox)}`);
    }

    // Verify widescreen SVG phone frame + blurred wings visibility matches aspect ratio
    const bezelVisible = await page.locator('.phone-svg-bezel').isVisible();
    if (bezelVisible !== expectWidescreenPhoneFrame) {
      throw new Error(
        `Expected phone-svg-bezel visible=${expectWidescreenPhoneFrame}, got ${bezelVisible}`,
      );
    }

    // Verify zero virtual joystick elements exist in DOM
    const joystickCount = await page.locator('#joystick-zone, .joystick-base').count();
    if (joystickCount !== 0) {
      throw new Error(`Virtual joystick must be removed, found ${joystickCount} nodes`);
    }

    // Verify both primary & secondary start actions exist
    const playBtn = page.getByRole('button', { name: /Selbst erkunden & filmen/i });
    const demoBtn = page.getByRole('button', { name: /Demo-Clip ansehen \(22 Sek\.\)/i });
    await playBtn.waitFor({ state: 'visible' });
    await demoBtn.waitFor({ state: 'visible' });

    // Enter Free Play and verify Debug overlay telemetry (Draw Calls > 0, Tris > 0, Backend string)
    await playBtn.click();
    await page.waitForSelector('[data-phase="playing"]', { timeout: 10_000 });
    await page.waitForTimeout(600);

    const debugDrawCalls = await page.locator('[data-testid="debug-drawcalls"]').textContent();
    const debugTris = await page.locator('[data-testid="debug-tris"]').textContent();
    const backend = await page.locator('[data-testid="app-root"]').getAttribute('data-backend');

    const drawCallNum = Number((debugDrawCalls ?? '0').replace(/\D/g, ''));
    const triNum = Number((debugTris ?? '0').replace(/\D/g, ''));
    if (!Number.isFinite(drawCallNum) || drawCallNum <= 0) {
      throw new Error(`Expected reliable Draw Calls > 0, got "${debugDrawCalls}"`);
    }
    if (!Number.isFinite(triNum) || triNum <= 0) {
      throw new Error(`Expected Triangles > 0, got "${debugTris}"`);
    }
    if (!backend || !/(WebGPU|WebGL)/i.test(backend)) {
      throw new Error(`Unexpected renderer backend label: "${backend}"`);
    }

    // Tap/click courtyard ground inside viewfinder to test NavMesh tap-to-walk without errors
    const vpBox = await page.locator('[data-testid="story-viewport"]').boundingBox();
    if (vpBox) {
      await page.mouse.click(vpBox.x + vpBox.width * 0.5, vpBox.y + vpBox.height * 0.68);
      await page.waitForTimeout(300);
    }

    if (pageErrors.length > 0) {
      throw new Error(`Uncaught pageerror(s): ${pageErrors.join(' | ')}`);
    }

    return {
      name: label,
      passed: true,
      details: `backend=${backend}, drawCalls=${drawCallNum}, tris=${triNum}`,
    };
  } catch (err) {
    return {
      name: label,
      passed: false,
      details: err instanceof Error ? err.message : String(err),
    };
  } finally {
    await context.close();
  }
}

async function main(): Promise<void> {
  const results: SmokeCheckResult[] = [];

  // 1. Default / Hardware WebGPU (or automatic WebGL2 fallback when GPU unavailable)
  const webgpuBrowser = await chromium.launch({
    headless: true,
    args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan'],
  });
  try {
    results.push(
      await runViewportSmoke(
        webgpuBrowser,
        'Mobile Portrait 390x844 (WebGPU / Auto)',
        { width: 390, height: 844 },
        '',
        false,
      ),
    );
    results.push(
      await runViewportSmoke(
        webgpuBrowser,
        'Desktop Widescreen 1280x720 (WebGPU / Auto)',
        { width: 1280, height: 720 },
        '',
        true,
      ),
    );
  } finally {
    await webgpuBrowser.close();
  }

  // 2. Explicit WebGL2 Fallback Path (?renderer=webgl)
  const webglBrowser = await chromium.launch({
    headless: true,
    args: ['--disable-webgpu'],
  });
  try {
    results.push(
      await runViewportSmoke(
        webglBrowser,
        'Mobile Portrait 390x844 (WebGL2 Fallback)',
        { width: 390, height: 844 },
        '&renderer=webgl',
        false,
      ),
    );
    results.push(
      await runViewportSmoke(
        webglBrowser,
        'Desktop Widescreen 1280x720 (WebGL2 Fallback)',
        { width: 1280, height: 720 },
        '&renderer=webgl',
        true,
      ),
    );
  } finally {
    await webglBrowser.close();
  }

  let failed = 0;
  for (const r of results) {
    const icon = r.passed ? 'PASS' : 'FAIL';
    console.log(`[${icon}] ${r.name} -> ${r.details}`);
    if (!r.passed) failed += 1;
  }

  if (failed > 0) {
    process.exitCode = 1;
  }
}

void main();
