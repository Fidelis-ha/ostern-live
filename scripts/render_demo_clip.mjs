#!/usr/bin/env node
/**
 * Phase 4.2: Automated 9:16 Demo-Clip Renderer (Playwright Chromium + Three.js + FFmpeg)
 * Produces:
 *   - exports/ostern-live-demo-9x16.mp4 (720x1280, 30 FPS, H.264 yuv420p + AAC 160k, WhatsApp Status ready)
 *   - public/assets/demo/ostern-live-demo-9x16.mp4 (preinstalled Story Archive demo)
 */

import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const EXPORTS_DIR = path.join(ROOT, 'exports');
const PUBLIC_DEMO_DIR = path.join(ROOT, 'public', 'scenes', 'hof-am-brunnen', 'legacy', 'demo');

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
  throw new Error(`Vite server did not respond at ${url}`);
}

async function main() {
  const ffmpeg = findFfmpeg();
  console.log('Using FFmpeg:', ffmpeg);

  fs.mkdirSync(EXPORTS_DIR, { recursive: true });
  fs.mkdirSync(PUBLIC_DEMO_DIR, { recursive: true });

  // 1. Start Vite HTTP server on port 5179 for clean headless capture
  const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  const port = 5179;
  const serverProc = spawn(process.execPath, [viteBin, '--mode', 'http', '--port', String(port), '--strictPort'], {
    cwd: ROOT,
    env: { ...process.env, VITE_NO_SSL: '1' },
    stdio: 'ignore',
  });

  const tmpFramesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ostern-demo-frames-'));

  try {
    const baseUrl = `http://127.0.0.1:${port}/?captureDemo=1`;
    await waitForServer(baseUrl);
    console.log('Vite capture server ready at', baseUrl);

    const browser = await chromium.launch({
      headless: true,
      args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'],
    });
    const context = await browser.newContext({
      viewport: { width: 1080, height: 1920 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__osternDemoReady === true, null, { timeout: 30000 });

    const fps = 30;
    const durationSec = 22;
    const totalFrames = fps * durationSec;
    console.log(`Rendering ${totalFrames} frames (1080x1920 @ ${fps} FPS)...`);

    for (let i = 0; i < totalFrames; i++) {
      const t = i / fps;
      await page.evaluate((timeSec) => {
        window.__osternDemoStep(timeSec);
      }, t);
      const framePath = path.join(tmpFramesDir, `frame_${String(i).padStart(4, '0')}.jpg`);
      await page.screenshot({ path: framePath, type: 'jpeg', quality: 92 });
      if ((i + 1) % 90 === 0 || i === totalFrames - 1) {
        console.log(`  Captured frame ${i + 1}/${totalFrames} (${t.toFixed(1)}s)`);
      }
    }

    await browser.close();

    // 2. Mix spatial courtyard ambient loops + synchronized German neural voice tracks via FFmpeg
    const outMp4 = path.join(EXPORTS_DIR, 'ostern-live-demo-9x16.mp4');
    const pubMp4 = path.join(PUBLIC_DEMO_DIR, 'ostern-live-demo-9x16.mp4');

    const ambDir = path.join(ROOT, 'public', 'scenes', 'hof-am-brunnen', 'legacy', 'audio', 'ambient');
    const voxDir = path.join(ROOT, 'public', 'scenes', 'hof-am-brunnen', 'legacy', 'audio', 'voices');

    const args = [
      '-y',
      '-framerate', String(fps),
      '-i', path.join(tmpFramesDir, 'frame_%04d.jpg'),
      '-stream_loop', '-1', '-i', path.join(ambDir, 'courtyard_murmur.mp3'),
      '-stream_loop', '-1', '-i', path.join(ambDir, 'water_spill_loop.mp3'),
      '-stream_loop', '-1', '-i', path.join(ambDir, 'carpenter_work_loop.mp3'),
      '-stream_loop', '-1', '-i', path.join(ambDir, 'chickens_goat_loop.mp3'),
      '-i', path.join(voxDir, 'demo_well_bg.mp3'),
      '-i', path.join(voxDir, 'demo_messenger_urgent.mp3'),
      '-i', path.join(voxDir, 'demo_listener_still.mp3'),
      '-filter_complex',
      [
        '[1:a]volume=0.34[mur]',
        '[2:a]volume=0.36[wat]',
        '[3:a]volume=0.25[carp]',
        '[4:a]volume=0.20[chk]',
        '[5:a]adelay=400|400,volume=0.95[v1]',
        '[6:a]adelay=7300|7300,volume=1.18[v2]',
        '[7:a]adelay=14900|14900,volume=1.18[v3]',
        '[mur][wat][carp][chk][v1][v2][v3]amix=inputs=7:duration=first:dropout_transition=0,afade=t=in:st=0:d=0.4,afade=t=out:st=21.3:d=0.7[aout]',
      ].join(';'),
      '-map', '0:v',
      '-map', '[aout]',
      '-t', String(durationSec),
      '-c:v', 'libx264',
      '-profile:v', 'high',
      '-level', '4.0',
      '-pix_fmt', 'yuv420p',
      '-crf', '20',
      '-preset', 'medium',
      '-c:a', 'aac',
      '-b:a', '160k',
      '-ar', '44100',
      '-ac', '2',
      '-movflags', '+faststart',
      outMp4,
    ];

    console.log('Encoding WhatsApp-compatible H.264/AAC MP4...');
    execFileSync(ffmpeg, args, { stdio: 'inherit' });
    fs.copyFileSync(outMp4, pubMp4);

    const stat = fs.statSync(outMp4);
    console.log(`SUCCESS! Saved ${outMp4} (${(stat.size / (1024 * 1024)).toFixed(2)} MB)`);
  } finally {
    serverProc.kill();
    fs.rmSync(tmpFramesDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
