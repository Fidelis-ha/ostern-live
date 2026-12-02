#!/usr/bin/env node
/**
 * Ink Dialog Compiler (PROJEKT_BIBEL.md §2 & §9)
 *
 * Compiles content/scenes/<sceneId>/dialog.ink -> public/scenes/<sceneId>/dialog.json
 * Uses inklecate (preferred, from G:\tools\ or PATH) with automatic fallback to inkjs/compiler.
 *
 * Usage:
 *   node pipeline/compile_ink.mjs [sceneId]
 *   node pipeline/compile_ink.mjs --input <file.ink> --output <dialog.json>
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
  let sceneId = 'hof-am-brunnen';

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--input' || a === '-i') input = argv[++i];
    else if (a === '--output' || a === '-o') output = argv[++i];
    else if (!a.startsWith('-')) sceneId = a;
  }

  return {
    input: input
      ? path.resolve(process.cwd(), input)
      : path.join(ROOT, 'content', 'scenes', sceneId, 'dialog.ink'),
    output: output
      ? path.resolve(process.cwd(), output)
      : path.join(ROOT, 'public', 'scenes', sceneId, 'dialog.json'),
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
  const { input, output } = parseArgs(process.argv.slice(2));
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
}

main();
