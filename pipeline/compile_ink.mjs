#!/usr/bin/env node
/**
 * Ink Dialog Compiler (PROJEKT_BIBEL.md §2 & §9)
 *
 * Compiles content/scenes/<sceneId>/dialog.ink -> public/scenes/<sceneId>/dialog.json
 * Uses inklecate (preferred, from G:\tools\ or PATH) with automatic fallback to inkjs/compiler.
 *
 * Usage:
 *   node pipeline/compile_ink.mjs [sceneId] [--strict-audio]
 *   node pipeline/compile_ink.mjs --input <file.ink> --output <dialog.json> [--voices-dir <dir>] [--strict-audio]
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function findInklecate() {
  const candidates = [
    process.env.INKLECATE_PATH,
    'G:\\tools\\inklecate\\inklecate.exe',
    'G:\\tools\\inklecate.exe',
    'inklecate',
  ].filter(Boolean);

  for (const bin of candidates) {
    try {
      const res = spawnSync(bin, ['-h'], { stdio: 'pipe' });
      if (res.status === 0 || (res.stdout && res.stdout.length > 0)) {
        return bin;
      }
    } catch {
      // try next
    }
  }
  return null;
}

function parseArgs(argv) {
  let input = null;
  let output = null;
  let voicesDir = null;
  let strictAudio = false;
  let sceneId = 'hof-am-brunnen';

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--input' || a === '-i') input = argv[++i];
    else if (a === '--output' || a === '-o') output = argv[++i];
    else if (a === '--voices-dir') voicesDir = argv[++i];
    else if (a === '--strict-audio') strictAudio = true;
    else if (!a.startsWith('-')) sceneId = a;
  }

  return {
    sceneId,
    strictAudio,
    input: input
      ? path.resolve(process.cwd(), input)
      : path.join(ROOT, 'content', 'scenes', sceneId, 'dialog.ink'),
    output: output
      ? path.resolve(process.cwd(), output)
      : path.join(ROOT, 'public', 'scenes', sceneId, 'dialog.json'),
    voicesDir: voicesDir
      ? path.resolve(process.cwd(), voicesDir)
      : path.join(ROOT, 'public', 'scenes', sceneId, 'audio', 'voices'),
    regiePath: path.join(ROOT, 'content', 'scenes', sceneId, 'regie_tts.json'),
  };
}

function extractInkAudioIds(inkPath) {
  const ids = new Set();
  const lines = fs.readFileSync(inkPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//')) continue;
    for (const match of trimmed.matchAll(/#\s*audio:([A-Za-z0-9_-]+)/g)) {
      ids.add(match[1]);
    }
  }
  return ids;
}

function crossCheckAudioIds({ inkPath, voicesDir, regiePath }) {
  const inkIds = extractInkAudioIds(inkPath);
  const errors = [];
  const warnings = [];

  // 1. Cross-check Ink <-> regie_tts.json
  if (fs.existsSync(regiePath)) {
    const regie = JSON.parse(fs.readFileSync(regiePath, 'utf8'));
    const regieIds = new Set((regie.zeilen ?? []).map((z) => z.id).filter(Boolean));
    for (const id of inkIds) {
      if (!regieIds.has(id)) {
        errors.push(`Ink-ID fehlt in regie_tts.json: ${id}`);
      }
    }
    for (const id of regieIds) {
      if (!inkIds.has(id)) {
        errors.push(`regie_tts.json-ID fehlt in dialog.ink: ${id}`);
      }
    }
  }

  // 2. Cross-check Ink <-> public/scenes/<id>/audio/voices/*.mp3 (+ *.lipsync.json)
  const mp3Ids = new Set();
  const lipsyncIds = new Set();
  if (fs.existsSync(voicesDir)) {
    for (const f of fs.readdirSync(voicesDir)) {
      if (f.toLowerCase().endsWith('.mp3')) {
        mp3Ids.add(f.slice(0, -4));
      } else if (f.toLowerCase().endsWith('.lipsync.json')) {
        lipsyncIds.add(f.slice(0, -'.lipsync.json'.length));
      }
    }
  }

  const missingMp3 = [...inkIds].filter((id) => !mp3Ids.has(id)).sort();
  const orphanMp3 = [...mp3Ids].filter((id) => !inkIds.has(id)).sort();
  const missingLipsync = [...inkIds].filter((id) => !lipsyncIds.has(id)).sort();
  const orphanLipsync = [...lipsyncIds].filter((id) => !inkIds.has(id)).sort();

  for (const id of missingMp3) {
    warnings.push(`Fehlende Sprachdatei für Ink-ID: ${id}.mp3`);
  }
  for (const id of orphanMp3) {
    errors.push(`Verwaiste Sprachdatei ohne Ink-Referenz: ${id}.mp3`);
  }
  for (const id of missingLipsync) {
    warnings.push(`Fehlende Lipsync-Datei für Ink-ID: ${id}.lipsync.json`);
  }
  for (const id of orphanLipsync) {
    errors.push(`Verwaiste Lipsync-Datei ohne Ink-Referenz: ${id}.lipsync.json`);
  }

  return {
    inkCount: inkIds.size,
    mp3Count: mp3Ids.size,
    lipsyncCount: lipsyncIds.size,
    missingMp3,
    orphanMp3,
    missingLipsync,
    orphanLipsync,
    errors,
    warnings,
  };
}

async function compileWithInkjs(inputPath, outputPath) {
  const { Compiler } = await import('inkjs/full');
  const source = fs.readFileSync(inputPath, 'utf8');
  const compiler = new Compiler(source, {
    fileHandler: {
      ResolveInkFilename: (filename) => path.resolve(path.dirname(inputPath), filename),
      LoadInkFileContents: (fullPath) => fs.readFileSync(fullPath, 'utf8'),
    },
  });
  const story = compiler.Compile();
  const jsonStr = story.ToJson();
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, jsonStr, 'utf8');
}

async function main() {
  const { input, output, voicesDir, regiePath, strictAudio } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(input)) {
    console.error(`ERROR: Ink source not found: ${input}`);
    process.exit(1);
  }

  fs.mkdirSync(path.dirname(output), { recursive: true });
  const inklecate = findInklecate();

  if (inklecate) {
    console.log(`Compiling with inklecate (${inklecate}): ${input} -> ${output}`);
    const res = spawnSync(inklecate, ['-o', output, input], { stdio: 'inherit' });
    if (res.status !== 0) {
      console.error(`inklecate exited with code ${res.status}`);
      process.exit(res.status ?? 1);
    }
  } else {
    console.log(`inklecate not found; falling back to inkjs compiler: ${input} -> ${output}`);
    try {
      await compileWithInkjs(input, output);
    } catch (err) {
      console.error('ERROR: Failed to compile Ink file. Install inklecate to G:\\tools\\inklecate\\ or add inkjs.');
      console.error(err.message);
      process.exit(1);
    }
  }

  // Strip UTF-8 BOM if inklecate wrote one and validate JSON
  const raw = fs.readFileSync(output, 'utf8').replace(/^\uFEFF/, '');
  JSON.parse(raw);
  fs.writeFileSync(output, raw, 'utf8');

  const kb = (Buffer.byteLength(raw, 'utf8') / 1024).toFixed(1);
  console.log(`Compiled Ink successfully: ${output} (${kb} KB)`);

  // Cross-check Ink audio IDs <-> regie_tts.json <-> audio/voices/*
  const audit = crossCheckAudioIds({ inkPath: input, voicesDir, regiePath });
  console.log(
    `Audio-ID-Prüfung: ${audit.inkCount} Ink-IDs | ${audit.mp3Count} MP3s | ${audit.lipsyncCount} Lipsync-JSONs`,
  );

  if (audit.errors.length > 0) {
    console.error('FEHLERLISTE (Ink <-> Regie / Verwaiste Dateien):');
    for (const e of audit.errors) console.error(`  - ${e}`);
  }
  if (audit.missingMp3.length > 0) {
    console.warn(
      `WARNUNG: ${audit.missingMp3.length} fehlende MP3-Datei(en) in ${voicesDir}: ${audit.missingMp3.slice(0, 8).join(', ')}${audit.missingMp3.length > 8 ? ` (+${audit.missingMp3.length - 8} weitere)` : ''}`,
    );
  }
  if (audit.missingLipsync.length > 0) {
    console.warn(
      `WARNUNG: ${audit.missingLipsync.length} fehlende Lipsync-JSON(s) in ${voicesDir}`,
    );
  }
  if (audit.errors.length === 0 && audit.missingMp3.length === 0 && audit.missingLipsync.length === 0) {
    console.log('Audio-ID-Prüfung: 100 % synchron (jede Ink-ID hat MP3 + Lipsync, keine verwaisten Dateien).');
  }

  if (audit.errors.length > 0 || (strictAudio && (audit.missingMp3.length > 0 || audit.missingLipsync.length > 0))) {
    process.exit(1);
  }
}

main();
