#!/usr/bin/env node
/**
 * Phase 5: End-to-End Verification of Portrait (390x844), Widescreen (1280x720),
 * Both Control Modes, Camera Reactions + Charisma Dialogue, Story Recording/Editor/IndexedDB Archive.
 */

import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = process.argv[2] || path.join(ROOT, 'exports', 'verify_shots');

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Server timeout at ${url}`);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  const port = 5181;
  const serverProc = spawn(
    process.execPath,
    [viteBin, '--mode', 'http', '--port', String(port), '--strictPort'],
    {
      cwd: ROOT,
      env: { ...process.env, VITE_NO_SSL: '1' },
      stdio: 'ignore',
    },
  );

  const consoleErrors = [];

  try {
    const url = `http://127.0.0.1:${port}/`;
    await waitForServer(url);

    const browser = await chromium.launch({
      headless: true,
      args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
    });

    // =========================================================================
    // 1. PORTRAIT VIEWPORT (390x844 - Smartphone 9:16)
    // =========================================================================
    const pCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const pPage = await pCtx.newPage();
    pPage.on('pageerror', (e) => consoleErrors.push(e.message));

    await pPage.goto(url, { waitUntil: 'networkidle' });
    await pPage.waitForFunction(
      () => document.getElementById('loading-status')?.textContent?.includes('Bereit'),
      null,
      { timeout: 30000 },
    );
    await pPage.screenshot({ path: path.join(OUT_DIR, '01_portrait_start_overlay.png') });

    // Start Free Play
    await pPage.click('#btn-start-play');
    await pPage.waitForTimeout(700);
    await pPage.screenshot({ path: path.join(OUT_DIR, '02_portrait_viewfinder_modeA_joystick.png') });

    // Switch to Mode B ("Kamera-Schwenk" / Tap-to-walk) & verify UI toggle
    await pPage.click('#btn-control-mode');
    await pPage.waitForTimeout(400);
    const modeText = await pPage.textContent('#control-mode-text');
    console.log('Mode B label:', modeText);
    await pPage.screenshot({ path: path.join(OUT_DIR, '03_portrait_modeB_tapwalk.png') });

    // Switch back to Mode A & walk forward toward WaterTrough / NPC_Messenger using KeyW
    await pPage.click('#btn-control-mode');
    await pPage.keyboard.down('KeyW');
    await pPage.waitForTimeout(1150);
    await pPage.keyboard.up('KeyW');
    await pPage.waitForTimeout(400);

    // Check proximity interact button & open Charisma interview
    const interactVisible = await pPage.isVisible('#btn-interact-npc');
    console.log('Proximity interact prompt visible:', interactVisible);
    await pPage.screenshot({ path: path.join(OUT_DIR, '04_portrait_npc_proximity_prompt.png') });

    if (interactVisible) {
      await pPage.click('#btn-interact-npc');
      await pPage.waitForTimeout(700);
      await pPage.screenshot({ path: path.join(OUT_DIR, '05_portrait_charisma_dialogue.png') });

      // Click first Charisma answer
      await pPage.click('.charisma-option-btn');
      await pPage.waitForTimeout(700);
      await pPage.screenshot({ path: path.join(OUT_DIR, '06_portrait_charisma_followup.png') });
      await pPage.click('#btn-close-dialogue');
    }

    // Record a 2.2s Story clip -> verify Story Editor opens -> add text -> save to IndexedDB -> check archive count!
    await pPage.click('#btn-shutter');
    await pPage.waitForTimeout(2200);
    await pPage.click('#btn-shutter');
    await pPage.waitForSelector('#story-editor:not(.hidden)', { timeout: 10000 });
    await pPage.waitForTimeout(500);
    await pPage.screenshot({ path: path.join(OUT_DIR, '07_portrait_story_editor.png') });

    await pPage.click('#btn-save-story');
    await pPage.waitForSelector('#story-editor', { state: 'hidden', timeout: 15000 });
    await pPage.waitForTimeout(400);
    const archiveCount = await pPage.textContent('#archive-count');
    console.log('Archive count after posting local Story:', archiveCount);

    await pPage.click('#btn-open-archive');
    await pPage.waitForTimeout(700);
    await pPage.screenshot({ path: path.join(OUT_DIR, '08_portrait_story_archive_player.png') });
    await pPage.click('#btn-archive-close');
    await pPage.waitForTimeout(300);

    // =========================================================================
    // 1B. CLOSE-UP EYE-LEVEL VISUAL QA ACROSS ALL 4 COURTYARD ZONES IN THREE.JS
    // =========================================================================
    // Zone 1: WaterTrough + NPC_Messenger + NPC_Listener + SpilledPitcher
    await pPage.evaluate(() => window.__osternDebugSetPose?.(0.15, 5.55, -0.10, -0.08));
    await pPage.waitForTimeout(350);
    await pPage.screenshot({ path: path.join(OUT_DIR, '10_zone_water_trough_closeup.png') });

    // Zone 2: CourtyardWell + Neighbor Women chatting
    await pPage.evaluate(() => window.__osternDebugSetPose?.(-0.05, 0.45, 0.05, -0.04));
    await pPage.waitForTimeout(350);
    await pPage.screenshot({ path: path.join(OUT_DIR, '11_zone_courtyard_well.png') });

    // Zone 3: CarpenterBench + Carpenter & Helper + Shavings
    await pPage.evaluate(() => window.__osternDebugSetPose?.(1.75, -1.55, -1.35, -0.10));
    await pPage.waitForTimeout(350);
    await pPage.screenshot({ path: path.join(OUT_DIR, '12_zone_carpenter_bench.png') });

    // Zone 4: GrainCorner + Horned Goat + Woman sorting grain + Amphorae
    await pPage.evaluate(() => window.__osternDebugSetPose?.(-0.65, 2.55, 0.96, -0.08));
    await pPage.waitForTimeout(350);
    await pPage.screenshot({ path: path.join(OUT_DIR, '13_zone_grain_and_goat.png') });

    // =========================================================================
    // 2. WIDESCREEN DESKTOP VIEWPORT (1280x720 - Blurred Wings + Sharp 9:16 Phone)
    // =========================================================================
    const wCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const wPage = await wCtx.newPage();
    wPage.on('pageerror', (e) => consoleErrors.push(e.message));

    await wPage.goto(url, { waitUntil: 'networkidle' });
    await wPage.waitForFunction(
      () => document.getElementById('loading-status')?.textContent?.includes('Bereit'),
      null,
      { timeout: 30000 },
    );
    await wPage.click('#btn-start-play');
    await wPage.waitForTimeout(800);

    const wingDisplay = await wPage.$eval(
      '#widescreen-backdrop-left',
      (el) => getComputedStyle(el).display,
    );
    const wingBackdrop = await wPage.$eval(
      '#widescreen-backdrop-left',
      (el) => getComputedStyle(el).backdropFilter || getComputedStyle(el).webkitBackdropFilter,
    );
    const phoneRect = await wPage.$eval('#phone-shell', (el) => {
      const r = el.getBoundingClientRect();
      return { width: Math.round(r.width), height: Math.round(r.height) };
    });
    console.log('Widescreen blur wing display:', wingDisplay, '| filter:', wingBackdrop);
    console.log('Central 9:16 phone shell rect:', phoneRect);

    await wPage.screenshot({ path: path.join(OUT_DIR, '09_widescreen_1280x720_dual_viewport.png') });

    await browser.close();

    if (consoleErrors.length > 0) {
      console.warn('Page errors observed:', consoleErrors);
    } else {
      console.log('ZERO runtime page errors across Portrait and Widescreen tests!');
    }
  } finally {
    serverProc.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
