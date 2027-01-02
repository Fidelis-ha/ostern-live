#!/usr/bin/env node
/**
 * M5 Deterministic 9:16 Demo-Clip Renderer (Hardware WebGPU + Fixed-Step EngineClock + FFmpeg)
 *
 * Reads `public/scenes/hof-am-brunnen/demo_timeline.json` & `voices_manifest.json`, captures
 * 660 frames (22.0 s @ 30 FPS) in 1080x1920 High Tier via real Hardware WebGPU Chrome
 * (with automatic WebGL2 fallback), mixes the canonical Gemini-TTS voices + spatial ambient
 * loops with Act 2/3 -6 dB ducking and -14 LUFS loudness normalization, and produces:
 *   1. exports/ostern-live-demo-9x16.mp4 (1080x1920, 30 fps, H.264 High yuv420p, AAC 48 kHz)
 *   2. public/scenes/hof-am-brunnen/demo/ostern-live-demo-9x16.mp4 (720x1280, < 25,000,000 B decimal)
 *   3. docs/gates/M5/demo_contact_sheet.png + docs/gates/M5/demo_ffprobe.json
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SCENE_ID = 'hof-am-brunnen';
const SCENE_DIR = path.join(ROOT, 'public', 'scenes', SCENE_ID);
const EXPORTS_DIR = path.join(ROOT, 'exports');
const PUBLIC_DEMO_DIR = path.join(SCENE_DIR, 'demo');
const GATE_M5_DIR = path.join(ROOT, 'docs', 'gates', 'M5');
const TMP_BASE = fs.existsSync('G:\\') ? 'G:\\tmp\\ostern-demo-render' : path.join(ROOT, '.tmp-demo-render');

function findBinary(exeName) {
  const localAppData = process.env.LOCALAPPDATA || '';
  const wingetDir = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
  if (fs.existsSync(wingetDir)) {
    const stack = [wingetDir];
    while (stack.length) {
      const cur = stack.pop();
      for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
        const full = path.join(cur, ent.name);
        if (ent.isDirectory()) stack.push(full);
        else if (ent.name.toLowerCase() === exeName.toLowerCase()) return full;
      }
    }
  }
  return exeName.replace(/\.exe$/i, '');
}

function resolveAmbientFile(filename) {
  const modern = path.join(SCENE_DIR, 'audio', 'ambient', filename);
  if (fs.existsSync(modern)) return modern;
  const legacy = path.join(SCENE_DIR, 'legacy', 'audio', 'ambient', filename);
  if (fs.existsSync(legacy)) return legacy;
  throw new Error(`Ambient audio file not found: ${filename}`);
}

async function launchHardwareWebGPUBrowser(probeUrl) {
  const commonArgs = [
    '--enable-unsafe-webgpu',
    '--ignore-gpu-blocklist',
    '--enable-gpu',
    '--use-angle=d3d11',
  ];

  const attempts = [
    { label: 'chrome-headless-new', channel: 'chrome', headless: true, args: ['--headless=new', ...commonArgs] },
    { label: 'chrome-headed-gpu', channel: 'chrome', headless: false, args: ['--window-position=40,40', ...commonArgs] },
    { label: 'chromium-headed-gpu', channel: undefined, headless: false, args: ['--window-position=40,40', ...commonArgs] },
  ];

  for (const attempt of attempts) {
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
      await probeCtx.close();
      console.log(`[render_demo] WebGPU probe [${attempt.label}]:`, gpuInfo);
      if (gpuInfo.ok && !gpuInfo.isFallbackAdapter) {
        return { browser, launchMode: attempt.label, gpuInfo };
      }
      await browser.close();
    } catch (e) {
      console.warn(`[render_demo] Launch [${attempt.label}] failed:`, String(e));
    }
  }

  // Fallback to WebGL2 headless if no hardware WebGPU adapter exists
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'],
  });
  return {
    browser,
    launchMode: 'chromium-webgl2-fallback',
    gpuInfo: { ok: false, isFallbackAdapter: true },
  };
}

async function main() {
  const ffmpeg = findBinary('ffmpeg.exe');
  const ffprobe = findBinary('ffprobe.exe');
  console.log('[render_demo] FFmpeg:', ffmpeg);

  const timeline = JSON.parse(fs.readFileSync(path.join(SCENE_DIR, 'demo_timeline.json'), 'utf8'));
  const voicesManifest = JSON.parse(
    fs.readFileSync(path.join(SCENE_DIR, 'audio', 'voices', 'voices_manifest.json'), 'utf8'),
  );

  const fps = 30;
  const durationSec = Number(timeline.durationSec) || 22.0;
  const totalFrames = Math.round(fps * durationSec);

  fs.mkdirSync(EXPORTS_DIR, { recursive: true });
  fs.mkdirSync(PUBLIC_DEMO_DIR, { recursive: true });
  fs.mkdirSync(GATE_M5_DIR, { recursive: true });
  fs.rmSync(TMP_BASE, { recursive: true, force: true });
  fs.mkdirSync(TMP_BASE, { recursive: true });

  process.env.DISABLE_HMR = 'true';
  const viteServer = await createServer({
    root: ROOT,
    configFile: path.join(ROOT, 'vite.config.ts'),
    server: {
      port: 5182,
      strictPort: false,
      host: '127.0.0.1',
      hmr: false,
      watch: null,
    },
  });
  await viteServer.listen();
  const port = viteServer.httpServer.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log('[render_demo] Vite server ready:', baseUrl);

  const { browser, launchMode, gpuInfo } = await launchHardwareWebGPUBrowser(
    `${baseUrl}/scenes/${SCENE_ID}/scene.json`,
  );

  try {
    // 540x960 CSS @ deviceScaleFactor 2 => exact native 1080x1920 pixels for BOTH
    // WebGPU 3D canvas (High preset maxDpr=2) AND crisp smartphone-scaled HUD/subtitles!
    const context = await browser.newContext({
      viewport: { width: 540, height: 960 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    const consoleErrors = [];
    const failedUrls = [];
    page.on('pageerror', (e) => consoleErrors.push(String(e)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('fonts.googleapis') && !res.url().includes('fonts.gstatic')) {
        failedUrls.push(`${res.status()} ${res.url()}`);
      }
    });

    const captureUrl = `${baseUrl}/demo?scene=${SCENE_ID}&captureDemo=1&tier=high`;
    console.log('[render_demo] Opening:', captureUrl);
    await page.goto(captureUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await page.waitForFunction(() => window.__osternDemoReady === true, null, { timeout: 90_000 });

    const backend = await page.locator('[data-testid="app-root"]').getAttribute('data-backend');
    console.log(`[render_demo] Ready! backend=${backend}, launchMode=${launchMode}, rendering ${totalFrames} frames (1080x1920 @ ${fps} fps)...`);

    // Warmup 2 ticks so GPU pipelines/KTX2 textures are fully resident
    await page.evaluate(() => {
      window.__osternDemoStep(0);
      window.__osternDemoStep(0);
    });
    await page.waitForTimeout(150);

    for (let i = 0; i < totalFrames; i++) {
      const t = i / fps;
      await page.evaluate((timeSec) => {
        window.__osternDemoStep(timeSec);
      }, t);
      const framePath = path.join(TMP_BASE, `frame_${String(i).padStart(4, '0')}.jpg`);
      await page.screenshot({ path: framePath, type: 'jpeg', quality: 92 });
      if ((i + 1) % 60 === 0 || i === totalFrames - 1) {
        console.log(`[render_demo] Captured frame ${i + 1}/${totalFrames} (${t.toFixed(2)}s)`);
      }
    }

    await context.close();
    if (consoleErrors.length > 0 || failedUrls.length > 0) {
      console.warn('[render_demo] Console/Network warnings:', { consoleErrors, failedUrls });
    }

    // Build FFmpeg audio mix from real Gemini-TTS voices + ambient loops with Act 2/3 -6 dB ducking
    const outMasterMp4 = path.join(EXPORTS_DIR, 'ostern-live-demo-9x16.mp4');
    const outPublicMp4 = path.join(PUBLIC_DEMO_DIR, 'ostern-live-demo-9x16.mp4');

    const ambMurmur = resolveAmbientFile('courtyard_murmur.mp3');
    const ambWater = resolveAmbientFile('water_spill_loop.mp3');
    const ambCarpenter = resolveAmbientFile('carpenter_work_loop.mp3');
    const ambAnimals = resolveAmbientFile('chickens_goat_loop.mp3');

    const voiceInputs = timeline.voices.map((cue) => {
      const entry = voicesManifest.lines[cue.id];
      if (!entry?.file) throw new Error(`Missing voice line in manifest: ${cue.id}`);
      const absFile = path.join(SCENE_DIR, entry.file);
      if (!fs.existsSync(absFile)) throw new Error(`Missing voice MP3: ${absFile}`);
      return { cue, absFile };
    });

    const inputArgs = [
      '-y',
      '-framerate', String(fps),
      '-i', path.join(TMP_BASE, 'frame_%04d.jpg'),
      '-stream_loop', '-1', '-i', ambMurmur,
      '-stream_loop', '-1', '-i', ambWater,
      '-stream_loop', '-1', '-i', ambCarpenter,
      '-stream_loop', '-1', '-i', ambAnimals,
    ];
    for (const v of voiceInputs) {
      inputArgs.push('-i', v.absFile);
    }

    // Dynamic ambient ducking: full everyday bustle in Act 1 (0-7s), -6 dB in Act 2/3 (7-22s),
    // while the spilling pitcher water trickle rises clearly in Act 2/3!
    const filterParts = [
      `[1:a]aformat=sample_rates=48000:channel_layouts=stereo,volume='if(lt(t,7.0),0.34,0.17)':eval=frame[mur]`,
      `[2:a]aformat=sample_rates=48000:channel_layouts=stereo,volume='if(lt(t,7.0),0.14,0.44)':eval=frame[wat]`,
      `[3:a]aformat=sample_rates=48000:channel_layouts=stereo,volume='if(lt(t,7.0),0.30,0.10)':eval=frame[carp]`,
      `[4:a]aformat=sample_rates=48000:channel_layouts=stereo,volume='if(lt(t,7.0),0.16,0.07)':eval=frame[ani]`,
    ];
    const mixTags = ['[mur]', '[wat]', '[carp]', '[ani]'];
    voiceInputs.forEach((v, idx) => {
      const inIdx = 5 + idx;
      const delayMs = Math.round(v.cue.startSec * 1000);
      const vol = (v.cue.volume ?? 1.0).toFixed(2);
      filterParts.push(
        `[${inIdx}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=${delayMs}|${delayMs},volume=${vol}[v${idx}]`,
      );
      mixTags.push(`[v${idx}]`);
    });

    filterParts.push(
      `${mixTags.join('')}amix=inputs=${mixTags.length}:duration=first:normalize=0:dropout_transition=0,` +
        `afade=t=in:st=0:d=0.35,afade=t=out:st=${(durationSec - 0.65).toFixed(2)}:d=0.65,` +
        `loudnorm=I=-14:TP=-1.5:LRA=11[aout]`,
    );

    const masterArgs = [
      ...inputArgs,
      '-filter_complex', filterParts.join(';'),
      '-map', '0:v',
      '-map', '[aout]',
      '-t', durationSec.toFixed(2),
      '-c:v', 'libx264',
      '-profile:v', 'high',
      '-level', '4.1',
      '-pix_fmt', 'yuv420p',
      '-crf', '19',
      '-preset', 'medium',
      '-c:a', 'aac',
      '-b:a', '160k',
      '-ar', '48000',
      '-ac', '2',
      '-movflags', '+faststart',
      outMasterMp4,
    ];

    console.log('[render_demo] Encoding 1080x1920 Master MP4 (-14 LUFS)...');
    execFileSync(ffmpeg, masterArgs, { stdio: 'inherit' });

    // Create compact 720x1280 Git/Web Story Archive copy strictly < 25,000,000 B decimal
    console.log('[render_demo] Encoding 720x1280 Web/Archive MP4 (< 25 MB decimal)...');
    execFileSync(
      ffmpeg,
      [
        '-y',
        '-i', outMasterMp4,
        '-vf', 'scale=720:1280:flags=lanczos',
        '-c:v', 'libx264',
        '-profile:v', 'high',
        '-level', '4.0',
        '-pix_fmt', 'yuv420p',
        '-preset', 'medium',
        '-crf', '23',
        '-maxrate', '2500k',
        '-bufsize', '5000k',
        '-c:a', 'aac',
        '-b:a', '128k',
        '-ar', '48000',
        '-ac', '2',
        '-movflags', '+faststart',
        outPublicMp4,
      ],
      { stdio: 'inherit' },
    );

    const masterBytes = fs.statSync(outMasterMp4).size;
    const publicBytes = fs.statSync(outPublicMp4).size;
    if (publicBytes >= 25_000_000) {
      throw new Error(`Public demo MP4 exceeds 25 MB decimal limit: ${publicBytes} bytes`);
    }

    // Run ffprobe on both MP4s
    const probeJson = (p) =>
      JSON.parse(
        execFileSync(ffprobe, ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', p], {
          encoding: 'utf8',
        }),
      );
    const probeReport = {
      generatedAt: new Date().toISOString(),
      launchMode,
      gpuInfo,
      backend,
      consoleErrors,
      failedUrls,
      master: { path: 'exports/ostern-live-demo-9x16.mp4', bytes: masterBytes, probe: probeJson(outMasterMp4) },
      publicWeb: {
        path: 'public/scenes/hof-am-brunnen/demo/ostern-live-demo-9x16.mp4',
        bytes: publicBytes,
        under25MBDecimal: publicBytes < 25_000_000,
        probe: probeJson(outPublicMp4),
      },
    };
    fs.writeFileSync(
      path.join(GATE_M5_DIR, 'demo_ffprobe.json'),
      JSON.stringify(probeReport, null, 2),
      'utf8',
    );

    // Extract 6 contact frames from Master MP4 and compose a 3x2 contact sheet via FFmpeg
    // Tiles: Well (1.8s), Carpenter (5.2s), Messenger (9.2s), Pitcher (14.4s), Listener (16.8s), End Card (21.0s)
    const sampleTimes = [1.8, 5.2, 9.2, 14.4, 16.8, 21.0];
    const tileArgs = [];
    for (let idx = 0; idx < sampleTimes.length; idx++) {
      const tilePath = path.join(TMP_BASE, `contact_${idx}.png`);
      execFileSync(ffmpeg, [
        '-y',
        '-ss', String(sampleTimes[idx]),
        '-i', outMasterMp4,
        '-frames:v', '1',
        '-vf', 'scale=360:640',
        tilePath,
      ], { stdio: 'ignore' });
      tileArgs.push('-i', tilePath);
    }

    const contactSheetPath = path.join(GATE_M5_DIR, 'demo_contact_sheet.png');
    execFileSync(ffmpeg, [
      '-y',
      ...tileArgs,
      '-filter_complex',
      '[0:v][1:v][2:v]hstack=inputs=3[top];[3:v][4:v][5:v]hstack=inputs=3[bot];[top][bot]vstack=inputs=2[out]',
      '-map', '[out]',
      contactSheetPath,
    ], { stdio: 'ignore' });

    console.log(
      `[render_demo] SUCCESS!\n` +
        `  Master 1080x1920: ${outMasterMp4} (${(masterBytes / 1_000_000).toFixed(2)} MB)\n` +
        `  Web     720x1280: ${outPublicMp4} (${(publicBytes / 1_000_000).toFixed(2)} MB < 25 MB PASS)\n` +
        `  Contact Sheet:    ${contactSheetPath}`,
    );
  } finally {
    await browser.close();
    await viteServer.close();
    fs.rmSync(TMP_BASE, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('[render_demo] FAILED:', err);
  process.exit(1);
});
