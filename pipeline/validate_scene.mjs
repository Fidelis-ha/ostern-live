#!/usr/bin/env node
/**
 * Validates a scene.json manifest against:
 *   1. public/scenes/scene.schema.json (JSON Schema Draft 2020-12)
 *   2. Referenced files on disk
 *   3. Node names & animation clips inside referenced GLBs (PROJEKT_BIBEL.md §5)
 *
 * Usage:
 *   node pipeline/validate_scene.mjs [path/to/scene.json] [--strict]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DEFAULT_SCENE = path.join(ROOT, 'public', 'scenes', 'hof-am-brunnen', 'scene.json');
const SCHEMA_PATH = path.join(ROOT, 'public', 'scenes', 'scene.schema.json');

const BIBEL_PREFIXES = [
  'ENV_',
  'PROP_',
  'NPC_',
  'ANIMAL_',
  'COL_',
  'NAV_',
  'POI_',
  'CAM_',
  'AUDIO_',
  'SPAWN_Player',
];

function readGlbJson(glbPath) {
  const buf = fs.readFileSync(glbPath);
  if (buf.length < 20 || buf.toString('ascii', 0, 4) !== 'glTF') {
    throw new Error(`Not a valid GLB file: ${glbPath}`);
  }
  const chunkLength = buf.readUInt32LE(12);
  const chunkType = buf.readUInt32LE(16);
  if (chunkType !== 0x4e4f534a) {
    throw new Error(`First GLB chunk is not JSON in ${glbPath}`);
  }
  return JSON.parse(buf.toString('utf8', 20, 20 + chunkLength));
}

const SHARED_DIR = path.join(ROOT, 'public', 'shared');

function resolveSceneAsset(sceneDir, relPath) {
  return path.resolve(sceneDir, relPath);
}

function isWithinAllowedRoots(absPath, sceneDir) {
  const norm = path.resolve(absPath);
  const inScene = norm === sceneDir || norm.startsWith(`${sceneDir}${path.sep}`);
  const inShared = norm === SHARED_DIR || norm.startsWith(`${SHARED_DIR}${path.sep}`);
  return inScene || inShared;
}

function main() {
  const args = process.argv.slice(2);
  const strictFlag = args.includes('--strict');
  const sceneArg = args.find((a) => !a.startsWith('--'));
  const scenePath = sceneArg ? path.resolve(process.cwd(), sceneArg) : DEFAULT_SCENE;

  const errors = [];
  const warnings = [];

  if (!fs.existsSync(scenePath)) {
    console.error(`ERROR: scene.json not found at ${scenePath}`);
    process.exit(1);
  }
  if (!fs.existsSync(SCHEMA_PATH)) {
    console.error(`ERROR: scene.schema.json not found at ${SCHEMA_PATH}`);
    process.exit(1);
  }

  const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(scenePath, 'utf8'));
  const sceneDir = path.dirname(scenePath);
  const isLegacy = Boolean(manifest.legacy) && !strictFlag;

  // 1. JSON Schema validation
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(schema);
  if (!validate(manifest)) {
    for (const err of validate.errors ?? []) {
      errors.push(`Schema error at "${err.instancePath || '/'}": ${err.message}`);
    }
  }

  // Folder name must match manifest.id
  const folderName = path.basename(sceneDir);
  if (manifest.id && folderName !== manifest.id) {
    errors.push(`Folder name "${folderName}" does not match manifest.id "${manifest.id}"`);
  }

  // 2. Check referenced files exist and do not escape scene/shared roots
  const fileChecks = [
    ['environment.tiers.low', manifest.environment?.tiers?.low],
    ['environment.tiers.medium', manifest.environment?.tiers?.medium],
    ['environment.tiers.high', manifest.environment?.tiers?.high],
    ['environment.hdri', manifest.environment?.hdri],
    ['environment.groundAo', manifest.environment?.groundAo],
    ['audio.voices', manifest.audio?.voices],
    ['audio.ambient', manifest.audio?.ambient],
    ['dialog', manifest.dialog],
    ['sharedAnimations', manifest.sharedAnimations],
    ['demoTimeline', manifest.demoTimeline],
    ['demo', manifest.demo],
  ];

  for (const [label, rel] of fileChecks) {
    if (!rel) continue;
    const abs = resolveSceneAsset(sceneDir, rel);
    if (!isWithinAllowedRoots(abs, sceneDir)) {
      errors.push(`Path traversal rejected for ${label}: ${rel}`);
      continue;
    }
    if (!fs.existsSync(abs)) {
      errors.push(`Missing referenced file for ${label}: ${rel} (${abs})`);
    }
  }

  // 3. Parse GLB JSON chunks (cached by absolute path)
  const glbCache = new Map();
  function getGlb(relPath) {
    const abs = resolveSceneAsset(sceneDir, relPath);
    if (glbCache.has(abs)) return glbCache.get(abs);
    if (!fs.existsSync(abs)) return null;
    try {
      const json = readGlbJson(abs);
      const nodes = new Set((json.nodes ?? []).map((n) => n.name).filter(Boolean));
      const animations = new Set((json.animations ?? []).map((a) => a.name).filter(Boolean));
      const info = { abs, json, nodes, animations };
      glbCache.set(abs, info);
      return info;
    } catch (e) {
      errors.push(`Failed to parse GLB ${relPath}: ${e.message}`);
      return null;
    }
  }

  const envGlb = manifest.environment?.tiers?.medium
    ? getGlb(manifest.environment.tiers.medium)
    : null;

  if (envGlb) {
    // Player spawn check
    const playerSpawn = manifest.player?.spawn;
    if (playerSpawn) {
      if (playerSpawn !== 'SPAWN_Player' && !isLegacy) {
        errors.push(`player.spawn must be "SPAWN_Player" per Bibel §5 (got "${playerSpawn}")`);
      }
      if (!envGlb.nodes.has(playerSpawn)) {
        const msg = `Player spawn node "${playerSpawn}" not found in environment GLB (${manifest.environment.tiers.medium})`;
        if (isLegacy) warnings.push(`[legacy] ${msg}`);
        else errors.push(msg);
      }
    }

    // Zone POI checks
    for (const zone of manifest.zones ?? []) {
      if (!zone.poi.startsWith('POI_') && !isLegacy) {
        errors.push(`Zone "${zone.id}" poi "${zone.poi}" must start with "POI_" per Bibel §5`);
      }
      if (!envGlb.nodes.has(zone.poi)) {
        const msg = `Zone "${zone.id}" POI node "${zone.poi}" not found in environment GLB`;
        if (isLegacy) warnings.push(`[legacy] ${msg}`);
        else errors.push(msg);
      }
    }

    // Character checks
    for (const ch of manifest.characters ?? []) {
      const chGlb = getGlb(ch.asset);
      if (!chGlb) {
        errors.push(`Character "${ch.id}" asset not found: ${ch.asset}`);
        continue;
      }
      if (!chGlb.nodes.has(ch.id)) {
        errors.push(`Character node "${ch.id}" not found in ${ch.asset}`);
      }
      if (!ch.spawn.startsWith('POI_') && !isLegacy) {
        errors.push(`Character "${ch.id}" spawn "${ch.spawn}" must start with "POI_" per Bibel §5`);
      }
      if (!envGlb.nodes.has(ch.spawn)) {
        const msg = `Character "${ch.id}" spawn node "${ch.spawn}" not found in environment GLB`;
        if (isLegacy) warnings.push(`[legacy] ${msg}`);
        else errors.push(msg);
      }
      if (ch.defaultClip && !chGlb.animations.has(ch.defaultClip)) {
        const msg = `Character "${ch.id}" defaultClip "${ch.defaultClip}" not found in ${ch.asset} animations`;
        if (isLegacy) warnings.push(`[legacy] ${msg}`);
        else errors.push(msg);
      }
    }

    // Bibel §5 prefix audit summary
    const prefixCounts = {};
    for (const prefix of BIBEL_PREFIXES) {
      prefixCounts[prefix] = [...envGlb.nodes].filter((n) =>
        prefix === 'SPAWN_Player' ? n === prefix : n.startsWith(prefix),
      ).length;
    }

    console.log(`Scene: ${manifest.id} (${isLegacy ? 'legacy mode' : 'strict Bibel §5 mode'})`);
    console.log(`Environment GLB nodes: ${envGlb.nodes.size}, animations: ${envGlb.animations.size}`);
    console.log('Bibel §5 prefix coverage:', JSON.stringify(prefixCounts));

    if (!isLegacy) {
      for (const reqPrefix of ['ENV_', 'COL_', 'NAV_', 'POI_', 'SPAWN_Player']) {
        if (prefixCounts[reqPrefix] === 0) {
          errors.push(`Missing required Bibel §5 nodes with prefix "${reqPrefix}" in environment GLB`);
        }
      }
    }
  }

  for (const w of warnings) {
    console.warn(`WARN:  ${w}`);
  }
  for (const e of errors) {
    console.error(`ERROR: ${e}`);
  }

  if (errors.length > 0) {
    console.error(`\nValidation FAILED with ${errors.length} error(s).`);
    process.exit(1);
  }
  console.log(`\nValidation PASSED (${warnings.length} warning(s)).`);
}

main();
