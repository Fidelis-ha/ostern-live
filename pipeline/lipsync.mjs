#!/usr/bin/env node
/**
 * Rhubarb Lip Sync Pipeline (PROJEKT_BIBEL.md §2, §5, §9)
 *
 * Runs Rhubarb Lip Sync (`-r phonetic --extendedShapes GHX --dialogFile <txt>`)
 * for each voice MP3 in `public/scenes/<sceneId>/audio/voices/` and writes
 * `<id>.lipsync.json` (mouth shapes A-H, X with timestamps).
 *
 * Because Rhubarb requires WAVE input, each MP3 is decoded to a temporary mono
 * 16-bit WAV on `G:\tmp\ostern-lipsync` (Bibel §3 storage rule) and cleaned up
 * automatically afterwards.
 *
 * Usage:
 *   node pipeline/lipsync.mjs [sceneId] [--force] [--only id1,id2] [--voices-dir <dir>]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DEFAULT_SCENE = 'hof-am-brunnen';

function findRhubarb() {
  const candidates = [
    process.env.RHUBARB_PATH,
    'G:\\tools\\rhubarb\\Rhubarb-Lip-Sync-1.14.0-Windows\\rhubarb.exe',
    'G:\\tools\\rhubarb\\rhubarb.exe',
    'rhubarb',
  ].filter(Boolean);

  for (const bin of candidates) {
    try {
      const res = spawnSync(bin, ['--version'], { stdio: 'pipe' });
      if (res.status === 0) return bin;
    } catch {
      // try next
    }
  }
  return null;
}

function findFfmpeg() {
  const candidates = [process.env.FFMPEG_PATH, 'ffmpeg'].filter(Boolean);
  for (const bin of candidates) {
    try {
      const res = spawnSync(bin, ['-version'], { stdio: 'pipe' });
      if (res.status === 0) return bin;
    } catch {
      // try next
    }
  }

  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) {
    const wingetRoot = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
    if (fs.existsSync(wingetRoot)) {
      const stack = [wingetRoot];
      while (stack.length > 0) {
        const dir = stack.pop();
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) stack.push(full);
          else if (entry.name.toLowerCase() === 'ffmpeg.exe') return full;
        }
      }
    }
  }
  return null;
}

function getTempDir() {
  const preferred = fs.existsSync('G:\\')
    ? 'G:\\tmp\\ostern-lipsync'
    : path.join(os.tmpdir(), 'ostern-lipsync');
  fs.mkdirSync(preferred, { recursive: true });
  return preferred;
}

function parseArgs(argv) {
  let sceneId = DEFAULT_SCENE;
  let force = false;
  let only = null;
  let voicesDir = null;

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--force' || a === '-f') force = true;
    else if (a === '--only') only = new Set((argv[++i] || '').split(',').map((s) => s.trim()).filter(Boolean));
    else if (a === '--voices-dir') voicesDir = path.resolve(process.cwd(), argv[++i]);
    else if (a === '--scene') sceneId = argv[++i];
    else if (!a.startsWith('-')) sceneId = a;
  }

  return { sceneId, force, only, voicesDir };
}

function loadDialogTexts(sceneId, voicesDir) {
  const texts = new Map();

  // 1. From regie_tts.json
  const regiePath = path.join(ROOT, 'content', 'scenes', sceneId, 'regie_tts.json');
  if (fs.existsSync(regiePath)) {
    const regie = JSON.parse(fs.readFileSync(regiePath, 'utf8'));
    for (const z of regie.zeilen ?? []) {
      if (z.id && z.text) texts.set(z.id, String(z.text).trim());
    }
  }

  // 2. Override/augment from voices_manifest.json if present
  const manifestPath = path.join(voicesDir, 'voices_manifest.json');
  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      for (const [id, entry] of Object.entries(manifest.lines ?? {})) {
        if (entry && typeof entry.text === 'string' && entry.text.trim()) {
          texts.set(id, entry.text.trim());
        }
      }
    } catch {
      // ignore malformed manifest
    }
  }

  return texts;
}

function runLipsyncForFile({ mp3Path, dialogText, outJsonPath, rhubarbBin, ffmpegBin, tempDir }) {
  const id = path.basename(mp3Path, path.extname(mp3Path));
  const tmpWav = path.join(tempDir, `${id}_${process.pid}.wav`);
  const tmpDialog = path.join(tempDir, `${id}_${process.pid}.txt`);

  try {
    // Decode MP3 -> 16-bit mono PCM WAV (Rhubarb requires WAVE format)
    const dec = spawnSync(
      ffmpegBin,
      ['-y', '-i', mp3Path, '-ac', '1', '-ar', '24000', '-c:a', 'pcm_s16le', tmpWav],
      { stdio: 'pipe' },
    );
    if (dec.status !== 0) {
      throw new Error(`ffmpeg decode failed for ${id}: ${dec.stderr?.toString('utf8') || ''}`);
    }

    const args = [
      '-r', 'phonetic',
      '-f', 'json',
      '--extendedShapes', 'GHX',
      '-q',
      '-o', outJsonPath,
    ];

    if (dialogText && dialogText.length > 0) {
      fs.writeFileSync(tmpDialog, `${dialogText}\n`, 'utf8');
      args.push('--dialogFile', tmpDialog);
    }

    args.push(tmpWav);

    const rh = spawnSync(rhubarbBin, args, { stdio: 'pipe', encoding: 'utf8' });
    if (rh.status !== 0) {
      throw new Error(`rhubarb failed for ${id} (exit ${rh.status}): ${rh.stderr || rh.stdout || ''}`);
    }

    // Normalize metadata.soundFile to portable relative filename and validate cues (A-H, X)
    const parsed = JSON.parse(fs.readFileSync(outJsonPath, 'utf8'));
    if (!parsed || !Array.isArray(parsed.mouthCues)) {
      throw new Error(`Invalid lipsync JSON generated for ${id}`);
    }
    parsed.metadata = {
      ...(parsed.metadata ?? {}),
      soundFile: path.basename(mp3Path),
    };
    fs.writeFileSync(outJsonPath, JSON.stringify(parsed, null, 2) + '\n', 'utf8');

    return {
      cueCount: parsed.mouthCues.length,
      duration: parsed.metadata.duration ?? null,
    };
  } finally {
    if (fs.existsSync(tmpWav)) fs.unlinkSync(tmpWav);
    if (fs.existsSync(tmpDialog)) fs.unlinkSync(tmpDialog);
  }
}

function main() {
  const { sceneId, force, only, voicesDir: customVoicesDir } = parseArgs(process.argv.slice(2));
  const voicesDir =
    customVoicesDir ?? path.join(ROOT, 'public', 'scenes', sceneId, 'audio', 'voices');

  const rhubarbBin = findRhubarb();
  if (!rhubarbBin) {
    console.error(
      'ERROR: Rhubarb Lip Sync not found. Set RHUBARB_PATH or install to G:\\tools\\rhubarb\\.',
    );
    process.exit(1);
  }

  const ffmpegBin = findFfmpeg();
  if (!ffmpegBin) {
    console.error('ERROR: ffmpeg not found in PATH or WinGet packages.');
    process.exit(1);
  }

  if (!fs.existsSync(voicesDir)) {
    console.error(`ERROR: Voices directory not found: ${voicesDir}`);
    process.exit(1);
  }

  const mp3Files = fs
    .readdirSync(voicesDir)
    .filter((f) => f.toLowerCase().endsWith('.mp3'))
    .sort();

  if (mp3Files.length === 0) {
    console.log(`No .mp3 files found in ${voicesDir}. Run pipeline/generate_voices.py first.`);
    return;
  }

  const dialogTexts = loadDialogTexts(sceneId, voicesDir);
  const tempDir = getTempDir();

  console.log(`Rhubarb: ${rhubarbBin}`);
  console.log(`FFmpeg:  ${ffmpegBin}`);
  console.log(`Voices:  ${voicesDir} (${mp3Files.length} MP3 file(s))`);

  let processed = 0;
  let skipped = 0;
  const errors = [];

  for (const fileName of mp3Files) {
    const id = path.basename(fileName, path.extname(fileName));
    if (only && !only.has(id)) continue;

    const mp3Path = path.join(voicesDir, fileName);
    const outJsonPath = path.join(voicesDir, `${id}.lipsync.json`);

    if (
      !force &&
      fs.existsSync(outJsonPath) &&
      fs.statSync(outJsonPath).mtimeMs >= fs.statSync(mp3Path).mtimeMs
    ) {
      skipped++;
      continue;
    }

    try {
      const dialogText = dialogTexts.get(id) || '';
      const info = runLipsyncForFile({
        mp3Path,
        dialogText,
        outJsonPath,
        rhubarbBin,
        ffmpegBin,
        tempDir,
      });
      processed++;
      console.log(
        `  [LIPSYNC] ${id.padEnd(24)} -> ${id}.lipsync.json (${info.cueCount} cues, ${
          info.duration != null ? `${Number(info.duration).toFixed(2)}s` : 'n/a'
        }${dialogText ? ', +dialogFile' : ''})`,
      );
    } catch (err) {
      errors.push(`${id}: ${err.message}`);
      console.error(`  [ERROR] ${id}: ${err.message}`);
    }
  }

  console.log(`\nLipsync summary: ${processed} generated, ${skipped} up-to-date, ${errors.length} error(s).`);
  if (errors.length > 0) {
    process.exit(1);
  }
}

main();
