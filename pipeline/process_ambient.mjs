#!/usr/bin/env node
/**
 * Ambient Loop & Foley Processor (PROJEKT_BIBEL.md §2, §5, §9)
 *
 * Processes raw downloaded ambient audio files from `pipeline/in/ambient/` into:
 *   - Seamless crossfade loops (for looping emitters) or clean trimmed one-shots (`footstep_earth`)
 *   - Two-pass EBU R128 loudness normalization to -24 LUFS (TP -2.0 dBTP, LRA 11)
 *   - Dual web delivery formats: OGG Vorbis (`.ogg`) + MP3 (`.mp3`) in
 *     `public/scenes/<sceneId>/audio/ambient/`
 *   - `public/scenes/<sceneId>/audio/ambient/ambient_manifest.json` bound to real
 *     `AUDIO_*` nodes from `env_med.glb` and compatible with `parseAmbientManifest()`
 *     in `src/game/audioMixer.ts`.
 *
 * Usage:
 *   node pipeline/process_ambient.mjs [sceneId] [--in-dir <dir>] [--out-dir <dir>] [--crossfade <sec>]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DEFAULT_SCENE = 'hof-am-brunnen';

const AUDIO_EXTS = new Set(['.wav', '.mp3', '.ogg', '.flac', '.aif', '.aiff', '.m4a']);
const TARGET_LUFS = -24.0;
const TARGET_TP = -2.0;
const TARGET_LRA = 11.0;

/**
 * Canonical emitter definitions aligned with `env_med.glb` AUDIO_* empties
 * and `src/game/audioMixer.ts` (`AmbientManifestEmitter`).
 */
const AMBIENT_SPECS = {
  courtyard_murmur: {
    id: 'courtyard_murmur',
    outStem: 'courtyard_murmur',
    node: 'AUDIO_CourtyardAmbience',
    bus: 'ambient',
    positional: false,
    loop: true,
    channels: 2,
    maxDurationSec: 24,
    crossfadeSec: 2.0,
    volume: 0.34,
    position: [0.0, 2.2, -3.5],
  },
  water_spill: {
    id: 'water_spill_loop',
    outStem: 'water_spill_loop',
    node: 'AUDIO_WaterSpill',
    zone: 'WaterTrough',
    bus: 'zones',
    positional: true,
    loop: true,
    channels: 1,
    maxDurationSec: 16,
    crossfadeSec: 1.5,
    volume: 0.82,
    refDistance: 1.5,
    maxDistance: 14.0,
    rolloffFactor: 1.4,
    preserveInZoneFocus: true,
    position: [1.093, 0.629, 1.824],
  },
  well_rope_bucket: {
    id: 'well_rope_bucket_loop',
    outStem: 'well_rope_bucket_loop',
    node: 'AUDIO_Well',
    zone: 'CourtyardWell',
    bus: 'zones',
    positional: true,
    loop: true,
    channels: 1,
    maxDurationSec: 18,
    crossfadeSec: 1.5,
    volume: 0.54,
    refDistance: 2.4,
    maxDistance: 15.0,
    rolloffFactor: 1.35,
    position: [-0.3, 1.05, -5.6],
  },
  chickens: {
    id: 'chickens_loop',
    outStem: 'chickens_loop',
    node: 'AUDIO_ChickensGoat',
    zone: 'CourtyardWell',
    bus: 'zones',
    positional: true,
    loop: true,
    channels: 1,
    maxDurationSec: 18,
    crossfadeSec: 1.5,
    volume: 0.5,
    refDistance: 2.5,
    maxDistance: 15.0,
    rolloffFactor: 1.35,
    position: [-0.4, 0.55, -2.4],
  },
  goat: {
    id: 'goat_loop',
    outStem: 'goat_loop',
    node: 'AUDIO_ChickensGoat',
    zone: 'CourtyardWell',
    bus: 'zones',
    positional: true,
    loop: true,
    channels: 1,
    maxDurationSec: 18,
    crossfadeSec: 1.5,
    volume: 0.42,
    refDistance: 2.5,
    maxDistance: 15.0,
    rolloffFactor: 1.35,
    position: [-0.4, 0.55, -2.4],
  },
  carpenter_plane: {
    id: 'carpenter_plane_loop',
    outStem: 'carpenter_plane_loop',
    node: 'AUDIO_Carpenter',
    zone: 'CarpenterBench',
    bus: 'zones',
    positional: true,
    loop: true,
    channels: 1,
    maxDurationSec: 16,
    crossfadeSec: 1.5,
    volume: 0.68,
    refDistance: 2.4,
    maxDistance: 15.0,
    rolloffFactor: 1.35,
    position: [3.45, 0.95, -6.55],
  },
  carpenter_knock: {
    id: 'carpenter_knock_loop',
    outStem: 'carpenter_knock_loop',
    node: 'AUDIO_Carpenter',
    zone: 'CarpenterBench',
    bus: 'zones',
    positional: true,
    loop: true,
    channels: 1,
    maxDurationSec: 16,
    crossfadeSec: 1.5,
    volume: 0.62,
    refDistance: 2.4,
    maxDistance: 15.0,
    rolloffFactor: 1.35,
    position: [3.45, 0.95, -6.55],
  },
  cloth_wind: {
    id: 'cloth_wind_loop',
    outStem: 'cloth_wind_loop',
    node: 'AUDIO_CourtyardAmbience',
    bus: 'ambient',
    positional: false,
    loop: true,
    channels: 2,
    maxDurationSec: 20,
    crossfadeSec: 2.0,
    volume: 0.24,
    position: [0.0, 2.2, -3.5],
  },
  footstep_earth: {
    id: 'footstep_earth',
    outStem: 'footstep_earth',
    bus: 'ui',
    positional: false,
    loop: false,
    channels: 1,
    maxDurationSec: 1.0,
    crossfadeSec: 0,
    volume: 0.24,
    excludeFromEmitters: true,
  },
};

function findFfmpeg() {
  for (const bin of [process.env.FFMPEG_PATH, 'ffmpeg'].filter(Boolean)) {
    try {
      if (spawnSync(bin, ['-version'], { stdio: 'pipe' }).status === 0) return bin;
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

function findFfprobe(ffmpegBin) {
  const sibling = path.join(path.dirname(ffmpegBin), process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe');
  if (fs.existsSync(sibling)) return sibling;
  return 'ffprobe';
}

function getTempDir() {
  const dir = fs.existsSync('G:\\') ? 'G:\\tmp\\ostern-ambient' : path.join(os.tmpdir(), 'ostern-ambient');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function probeDuration(filePath, ffprobeBin) {
  const res = spawnSync(
    ffprobeBin,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8', stdio: 'pipe' },
  );
  const val = Number.parseFloat((res.stdout || '').trim());
  return Number.isFinite(val) ? val : 0;
}

function measureLoudnorm(wavPath, ffmpegBin) {
  const pass1 = spawnSync(
    ffmpegBin,
    [
      '-hide_banner',
      '-i', wavPath,
      '-af', `loudnorm=I=${TARGET_LUFS}:TP=${TARGET_TP}:LRA=${TARGET_LRA}:print_format=json`,
      '-f', 'null',
      '-',
    ],
    { encoding: 'utf8', stdio: 'pipe' },
  );
  const match = (pass1.stderr || '').match(/\{[^{}]*"input_i"[^{}]*\}/s);
  if (!match) return `loudnorm=I=${TARGET_LUFS}:TP=${TARGET_TP}:LRA=${TARGET_LRA}`;
  try {
    const s = JSON.parse(match[0]);
    const keys = ['input_i', 'input_tp', 'input_lra', 'input_thresh', 'target_offset'];
    if (keys.every((k) => s[k] != null && !['-inf', 'inf', 'nan'].includes(String(s[k])))) {
      return (
        `loudnorm=I=${TARGET_LUFS}:TP=${TARGET_TP}:LRA=${TARGET_LRA}:` +
        `measured_I=${s.input_i}:measured_TP=${s.input_tp}:measured_LRA=${s.input_lra}:` +
        `measured_thresh=${s.input_thresh}:offset=${s.target_offset}:linear=true`
      );
    }
  } catch {
    // fallback to single-pass
  }
  return `loudnorm=I=${TARGET_LUFS}:TP=${TARGET_TP}:LRA=${TARGET_LRA}`;
}

function resolveSpecForStem(stem) {
  const norm = stem.toLowerCase().replace(/_loop$/, '');
  if (AMBIENT_SPECS[norm]) return AMBIENT_SPECS[norm];
  // Fuzzy match by prefix
  for (const [key, spec] of Object.entries(AMBIENT_SPECS)) {
    if (norm.startsWith(key)) return spec;
  }
  return {
    id: stem.endsWith('_loop') ? stem : `${stem}_loop`,
    outStem: stem.endsWith('_loop') ? stem : `${stem}_loop`,
    bus: 'ambient',
    positional: false,
    loop: true,
    channels: 1,
    maxDurationSec: 18,
    crossfadeSec: 1.5,
    volume: 0.45,
  };
}

function processSingleFile({ rawPath, spec, outDir, ffmpegBin, ffprobeBin, tempDir, overrideCrossfade }) {
  const srcDur = probeDuration(rawPath, ffprobeBin);
  if (srcDur <= 0.05) {
    throw new Error(`Invalid or empty audio file: ${rawPath}`);
  }

  const tmpStage1 = path.join(tempDir, `${spec.outStem}_stage1_${process.pid}.wav`);
  const tmpLoop = path.join(tempDir, `${spec.outStem}_loop_${process.pid}.wav`);
  const outOgg = path.join(outDir, `${spec.outStem}.ogg`);
  const outMp3 = path.join(outDir, `${spec.outStem}.mp3`);

  try {
    const ch = String(spec.channels || 1);
    const clipLen = spec.maxDurationSec ? Math.min(srcDur, spec.maxDurationSec) : srcDur;

    // 1. Decode & clamp length -> 48 kHz WAV
    const dec = spawnSync(
      ffmpegBin,
      ['-y', '-i', rawPath, '-t', clipLen.toFixed(3), '-ac', ch, '-ar', '48000', '-c:a', 'pcm_s16le', tmpStage1],
      { stdio: 'pipe' },
    );
    if (dec.status !== 0) {
      throw new Error(`ffmpeg decode failed: ${dec.stderr?.toString('utf8') || ''}`);
    }

    // 2. Seamless loop via tail-to-head acrossfade (or clean copy for one-shot sfx)
    const fadeSec = overrideCrossfade ?? spec.crossfadeSec ?? 1.5;
    if (spec.loop && fadeSec > 0 && clipLen > fadeSec * 2.5) {
      const splitAt = (clipLen - fadeSec).toFixed(4);
      const filterComplex =
        `[0:a]asplit=2[a1][a2];` +
        `[a1]atrim=start=0:end=${splitAt},asetpts=PTS-STARTPTS[body];` +
        `[a2]atrim=start=${splitAt}:end=${clipLen.toFixed(4)},asetpts=PTS-STARTPTS[tail];` +
        `[tail][body]acrossfade=d=${fadeSec.toFixed(3)}:c1=tri:c2=tri[out]`;

      const lp = spawnSync(
        ffmpegBin,
        ['-y', '-i', tmpStage1, '-filter_complex', filterComplex, '-map', '[out]', '-ac', ch, '-ar', '48000', tmpLoop],
        { stdio: 'pipe' },
      );
      if (lp.status !== 0) {
        throw new Error(`ffmpeg crossfade loop failed: ${lp.stderr?.toString('utf8') || ''}`);
      }
    } else {
      fs.copyFileSync(tmpStage1, tmpLoop);
    }

    // 3. Two-pass EBU R128 loudness normalization to -24 LUFS -> OGG + MP3
    const loudnormAf = `highpass=f=40,${measureLoudnorm(tmpLoop, ffmpegBin)}`;

    const encOgg = spawnSync(
      ffmpegBin,
      ['-y', '-i', tmpLoop, '-af', loudnormAf, '-ac', ch, '-ar', '48000', '-c:a', 'libvorbis', '-q:a', '5', outOgg],
      { stdio: 'pipe' },
    );
    if (encOgg.status !== 0) {
      throw new Error(`ffmpeg OGG encode failed: ${encOgg.stderr?.toString('utf8') || ''}`);
    }

    const encMp3 = spawnSync(
      ffmpegBin,
      ['-y', '-i', tmpLoop, '-af', loudnormAf, '-ac', ch, '-ar', '48000', '-c:a', 'libmp3lame', '-b:a', '128k', outMp3],
      { stdio: 'pipe' },
    );
    if (encMp3.status !== 0) {
      throw new Error(`ffmpeg MP3 encode failed: ${encMp3.stderr?.toString('utf8') || ''}`);
    }

    const duration = Number(probeDuration(outOgg, ffprobeBin).toFixed(2));
    return { outOgg, outMp3, duration };
  } finally {
    if (fs.existsSync(tmpStage1)) fs.unlinkSync(tmpStage1);
    if (fs.existsSync(tmpLoop)) fs.unlinkSync(tmpLoop);
  }
}

function parseArgs(argv) {
  let sceneId = DEFAULT_SCENE;
  let inDir = null;
  let outDir = null;
  let crossfade = null;

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--in-dir') inDir = path.resolve(process.cwd(), argv[++i]);
    else if (a === '--out-dir') outDir = path.resolve(process.cwd(), argv[++i]);
    else if (a === '--crossfade') crossfade = Number.parseFloat(argv[++i]);
    else if (!a.startsWith('-')) sceneId = a;
  }

  return {
    sceneId,
    inDir: inDir ?? path.join(ROOT, 'pipeline', 'in', 'ambient'),
    outDir: outDir ?? path.join(ROOT, 'public', 'scenes', sceneId, 'audio', 'ambient'),
    crossfade: Number.isFinite(crossfade) ? crossfade : null,
  };
}

function main() {
  const { sceneId, inDir, outDir, crossfade } = parseArgs(process.argv.slice(2));
  fs.mkdirSync(inDir, { recursive: true });
  fs.mkdirSync(outDir, { recursive: true });

  const ffmpegBin = findFfmpeg();
  if (!ffmpegBin) {
    console.error('ERROR: ffmpeg not found.');
    process.exit(1);
  }
  const ffprobeBin = findFfprobe(ffmpegBin);
  const tempDir = getTempDir();

  const rawFiles = fs
    .readdirSync(inDir)
    .filter((f) => AUDIO_EXTS.has(path.extname(f).toLowerCase()))
    .sort();

  if (rawFiles.length === 0) {
    console.log(`Keine Rohdateien in ${inDir} gefunden.`);
    console.log('Bitte benötigte CC0-/Sonniss-Sounds gemäß pipeline/AMBIENT_SOURCING.md herunterladen und dort ablegen.');
    console.log('Erwartete Dateinamen:', Object.keys(AMBIENT_SPECS).map((k) => `${k}.wav`).join(', '));
    return;
  }

  const emitters = [];
  const processedStems = new Set();

  for (const fileName of rawFiles) {
    const stem = path.basename(fileName, path.extname(fileName));
    const spec = resolveSpecForStem(stem);
    const rawPath = path.join(inDir, fileName);

    const res = processSingleFile({
      rawPath,
      spec,
      outDir,
      ffmpegBin,
      ffprobeBin,
      tempDir,
      overrideCrossfade: crossfade,
    });

    processedStems.add(spec.outStem);
    console.log(
      `  [AMBIENT] ${fileName.padEnd(26)} -> ${spec.outStem}.{ogg,mp3} (${res.duration.toFixed(2)}s, -24 LUFS${
        spec.loop ? ', seamless loop' : ', one-shot'
      })`,
    );

    if (!spec.excludeFromEmitters) {
      const entry = {
        id: spec.id,
        file: `audio/ambient/${spec.outStem}.mp3`,
        oggFile: `audio/ambient/${spec.outStem}.ogg`,
        mp3File: `audio/ambient/${spec.outStem}.mp3`,
        ...(spec.node ? { node: spec.node } : {}),
        ...(spec.zone ? { zone: spec.zone } : {}),
        bus: spec.bus,
        positional: spec.positional,
        loop: spec.loop,
        volume: spec.volume,
        ...(spec.refDistance != null ? { refDistance: spec.refDistance } : {}),
        ...(spec.maxDistance != null ? { maxDistance: spec.maxDistance } : {}),
        ...(spec.rolloffFactor != null ? { rolloffFactor: spec.rolloffFactor } : {}),
        ...(spec.preserveInZoneFocus ? { preserveInZoneFocus: true } : {}),
        ...(spec.position ? { position: spec.position } : {}),
        duration: res.duration,
        loudnessLufs: TARGET_LUFS,
      };
      emitters.push(entry);
    }
  }

  const manifestPath = path.join(outDir, 'ambient_manifest.json');
  const manifest = {
    sceneId,
    generatedWith: 'pipeline/process_ambient.mjs (ffmpeg crossfade + -24 LUFS OGG/MP3)',
    loudnessTargetLufs: TARGET_LUFS,
    emitters,
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`\nAmbient-Manifest geschrieben: ${manifestPath} (${emitters.length} Emitter)`);
}

main();
