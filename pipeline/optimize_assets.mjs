#!/usr/bin/env node
/**
 * Asset Optimization Pipeline (PROJEKT_BIBEL.md §2 & §6)
 *
 * Processes a source GLB into quality tiers (low=512, medium=1024, high=2048):
 *   - dedup, prune, GPU instancing (EXT_mesh_gpu_instancing)
 *   - Meshopt compression (EXT_meshopt_compression)
 *   - KTX2 textures via toktx / @gltf-transform/cli:
 *       * UASTC for normal / occlusion / metallicRoughness / lightmap textures
 *       * ETC1S for baseColor / albedo textures
 *
 * Usage:
 *   node pipeline/optimize_assets.mjs --input <src.glb> --out-dir <dir> [--name env] [--tiers low,medium,high] [--skip-ktx2]
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, instance, meshopt, textureCompress } from '@gltf-transform/functions';

const TIER_CONFIG = {
  low: {
    suffix: 'low',
    maxTexSize: 512,
    normalMaxSize: 512,
    mrMaxSize: 256,
    aoMaxSize: 256,
    etc1sQuality: 128,
    uastcLevel: 2,
    rdoLambda: 4.0,
  },
  medium: {
    suffix: 'med',
    maxTexSize: 1024,
    normalMaxSize: 512,
    mrMaxSize: 512,
    aoMaxSize: 256,
    etc1sQuality: 192,
    uastcLevel: 2,
    rdoLambda: 2.5,
  },
  high: {
    suffix: 'high',
    maxTexSize: 2048,
    normalMaxSize: 1024,
    mrMaxSize: 512,
    aoMaxSize: 512,
    etc1sQuality: 224,
    uastcLevel: 2,
    rdoLambda: 2.5,
  },
};

function parseArgs(argv) {
  const opts = {
    input: null,
    outDir: null,
    name: null,
    tiers: ['low', 'medium', 'high'],
    skipKtx2: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--input' || a === '-i') opts.input = argv[++i];
    else if (a === '--out-dir' || a === '-o') opts.outDir = argv[++i];
    else if (a === '--name' || a === '-n') opts.name = argv[++i];
    else if (a === '--tiers') opts.tiers = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--skip-ktx2') opts.skipKtx2 = true;
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node pipeline/optimize_assets.mjs --input <src.glb> --out-dir <dir> [--name env] [--tiers low,medium,high] [--skip-ktx2]');
      process.exit(0);
    }
  }
  return opts;
}

function findToktx() {
  const candidates = [
    process.env.TOKTX_PATH,
    'G:\\tools\\KTX-Software\\bin\\toktx.exe',
    'G:\\tools\\ktx\\bin\\toktx.exe',
    'toktx',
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

function runGltfTransformCli(args, envExtra = {}) {
  const cliScript = path.resolve(process.cwd(), 'node_modules/@gltf-transform/cli/bin/cli.js');
  execFileSync(process.execPath, [cliScript, ...args], {
    stdio: 'inherit',
    env: { ...process.env, ...envExtra },
  });
}

async function optimizeTier(inputPath, outPath, tierName, cfg, toktxBin, skipKtx2) {
  console.log(`\n[${tierName}] Optimizing ${path.basename(inputPath)} -> ${path.basename(outPath)} (maxTex=${cfg.maxTexSize}px)...`);

  let meshoptEncoder = null;
  let meshoptDecoder = null;
  try {
    const mod = await import('meshoptimizer');
    meshoptEncoder = mod.MeshoptEncoder;
    meshoptDecoder = mod.MeshoptDecoder;
    await meshoptEncoder.ready;
    await meshoptDecoder.ready;
  } catch {
    console.warn(`[${tierName}] meshoptimizer package not found; skipping meshopt compression in JS pass.`);
  }

  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const deps = {};
  if (meshoptEncoder) deps['meshopt.encoder'] = meshoptEncoder;
  if (meshoptDecoder) deps['meshopt.decoder'] = meshoptDecoder;
  if (Object.keys(deps).length > 0) io.registerDependencies(deps);

  const doc = await io.read(inputPath);

  const transforms = [
    dedup(),
    // Preserve UV1 (lightmaps), COLOR_0 (weathering), and morph-target/shapekey attributes on rigged characters
    prune({
      keepAttributes: true,
      keepLeaves: true,
      propertyTypes: ['TEXTURE', 'MATERIAL', 'MESH'],
    }),
  ];

  // Resize textures per material slot if sharp is available; otherwise fall back to slot-aware gltf-transform CLI resize
  let resizedInJs = false;
  try {
    const sharpMod = await import('sharp');
    transforms.push(
      textureCompress({
        encoder: sharpMod.default,
        slots: /^(occlusionTexture)$/,
        resize: [cfg.aoMaxSize, cfg.aoMaxSize],
      }),
      textureCompress({
        encoder: sharpMod.default,
        slots: /^(metallicRoughnessTexture)$/,
        resize: [cfg.mrMaxSize, cfg.mrMaxSize],
      }),
      textureCompress({
        encoder: sharpMod.default,
        slots: /^(normalTexture)$/,
        resize: [cfg.normalMaxSize, cfg.normalMaxSize],
      }),
      textureCompress({
        encoder: sharpMod.default,
        slots: /^(baseColorTexture|emissiveTexture)$/,
        resize: [cfg.maxTexSize, cfg.maxTexSize],
      }),
    );
    resizedInJs = true;
  } catch {
    console.log(
      `[${tierName}] Using slot-aware gltf-transform CLI resize (albedo=${cfg.maxTexSize}, normal=${cfg.normalMaxSize}, mr=${cfg.mrMaxSize}, ao=${cfg.aoMaxSize}).`,
    );
  }

  if (meshoptEncoder && (skipKtx2 || !toktxBin)) {
    transforms.push(meshopt({ encoder: meshoptEncoder, level: 'medium' }));
  }

  await doc.transform(...transforms);

  // GPU-instance repeated static meshes (e.g. PROP_*) even when separate skinned/animated nodes (ANIMAL_*) exist in the GLB
  {
    const root = doc.getRoot();
    const animatedOrSkinnedNodes = new Set();
    for (const anim of root.listAnimations()) {
      for (const ch of anim.listChannels()) {
        const tgt = ch.getTargetNode();
        if (tgt) animatedOrSkinnedNodes.add(tgt);
      }
    }
    for (const n of root.listNodes()) {
      if (n.getSkin()) animatedOrSkinnedNodes.add(n);
    }
    const meshNodeCounts = new Map();
    for (const n of root.listNodes()) {
      const m = n.getMesh();
      if (m) meshNodeCounts.set(m, (meshNodeCounts.get(m) ?? 0) + 1);
    }
    let hasAnimatedDuplicateMesh = false;
    for (const n of animatedOrSkinnedNodes) {
      const m = n.getMesh();
      if (m && (meshNodeCounts.get(m) ?? 0) >= 2) {
        hasAnimatedDuplicateMesh = true;
        break;
      }
    }
    if (!hasAnimatedDuplicateMesh) {
      const origListAnimations = root.listAnimations.bind(root);
      root.listAnimations = () => [];
      try {
        await doc.transform(instance({ min: 2 }));
      } finally {
        root.listAnimations = origListAnimations;
      }
    } else {
      console.warn(`[${tierName}] Skipping GPU instancing because an animated/skinned node shares a duplicated mesh.`);
    }
  }

  // Tag exclusive data textures by slot so gltf-transform CLI can resize AO / Roughness / Normal independently
  if (!resizedInJs && !skipKtx2 && toktxBin) {
    const albedoSet = new Set();
    const normalSet = new Set();
    const mrSet = new Set();
    const aoSet = new Set();
    for (const mat of doc.getRoot().listMaterials()) {
      const bc = mat.getBaseColorTexture();
      const em = mat.getEmissiveTexture();
      const nr = mat.getNormalTexture();
      const mr = mat.getMetallicRoughnessTexture();
      const ao = mat.getOcclusionTexture();
      if (bc) albedoSet.add(bc);
      if (em) albedoSet.add(em);
      if (nr) normalSet.add(nr);
      if (mr) mrSet.add(mr);
      if (ao) aoSet.add(ao);
    }
    for (const tex of doc.getRoot().listTextures()) {
      const n = tex.getName() || 'tex';
      if (aoSet.has(tex) && !albedoSet.has(tex) && !normalSet.has(tex) && !mrSet.has(tex)) {
        if (!n.startsWith('__ao__')) tex.setName(`__ao__${n}`);
      } else if (mrSet.has(tex) && !albedoSet.has(tex) && !normalSet.has(tex)) {
        if (!n.startsWith('__mr__')) tex.setName(`__mr__${n}`);
      } else if (normalSet.has(tex) && !albedoSet.has(tex)) {
        if (!n.startsWith('__nor__')) tex.setName(`__nor__${n}`);
      }
    }
  }

  const tmpMid = skipKtx2 || !toktxBin ? outPath : outPath.replace(/\.glb$/i, '.pre_ktx2.glb');
  await io.write(tmpMid, doc);

  if (!skipKtx2 && toktxBin) {
    const toktxDir = path.dirname(toktxBin);
    const pathSep = process.platform === 'win32' ? ';' : ':';
    const envWithToktx = toktxDir && toktxDir !== '.'
      ? { PATH: `${toktxDir}${pathSep}${process.env.PATH || ''}` }
      : {};

    let ktxInput = tmpMid;
    const tmpResizedFiles = [];
    if (!resizedInJs) {
      const steps = [
        { tag: 'ao', pattern: '__ao__*', size: cfg.aoMaxSize },
        { tag: 'mr', pattern: '__mr__*', size: cfg.mrMaxSize },
        { tag: 'nor', pattern: '__nor__*', size: cfg.normalMaxSize },
        { tag: 'all', pattern: null, size: cfg.maxTexSize },
      ];
      for (const st of steps) {
        const nextOut = outPath.replace(/\.glb$/i, `.rs_${st.tag}.glb`);
        const cliArgs = ['resize', ktxInput, nextOut, '--width', String(st.size), '--height', String(st.size)];
        if (st.pattern) cliArgs.push('--pattern', st.pattern);
        runGltfTransformCli(cliArgs, envWithToktx);
        tmpResizedFiles.push(nextOut);
        ktxInput = nextOut;
      }
    }

    const tmpUastc = outPath.replace(/\.glb$/i, '.uastc_tmp.glb');
    const tmpEtc1s = outPath.replace(/\.glb$/i, '.etc1s_tmp.glb');
    // 1. UASTC (+ RDO + Zstd) for non-color data maps: normal, occlusion & metallicRoughness (Bibel §2 / DEC-004)
    runGltfTransformCli(
      [
        'uastc',
        ktxInput,
        tmpUastc,
        '--slots',
        '{normalTexture,occlusionTexture,metallicRoughnessTexture}',
        '--level',
        String(cfg.uastcLevel),
        '--rdo',
        '--rdo-lambda',
        String(cfg.rdoLambda ?? 2.0),
        '--zstd',
        '18',
      ],
      envWithToktx,
    );
    // 2. ETC1S for sRGB color/albedo & emissive maps
    runGltfTransformCli(
      [
        'etc1s',
        tmpUastc,
        tmpEtc1s,
        '--slots',
        '{baseColorTexture,emissiveTexture}',
        '--quality',
        String(cfg.etc1sQuality),
      ],
      envWithToktx,
    );
    // 3. Apply Meshopt compression AFTER KTX2 so EXT_meshopt_compression is preserved in final GLB
    runGltfTransformCli(['meshopt', tmpEtc1s, outPath, '--level', 'medium'], envWithToktx);

    fs.rmSync(tmpMid, { force: true });
    for (const f of tmpResizedFiles) fs.rmSync(f, { force: true });
    fs.rmSync(tmpUastc, { force: true });
    fs.rmSync(tmpEtc1s, { force: true });
  } else if (!skipKtx2 && !toktxBin) {
    console.warn(`[${tierName}] toktx not found; skipped KTX2 transcoding. Install KTX-Software on G:\\tools\\KTX-Software.`);
  }

  const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
  console.log(`[${tierName}] Wrote ${outPath} (${sizeMb} MB)`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.input || !opts.outDir) {
    console.error('ERROR: --input and --out-dir are required.');
    console.error('Example: node pipeline/optimize_assets.mjs --input blender/env_raw.glb --out-dir public/scenes/hof-am-brunnen --name env');
    process.exit(1);
  }

  const inputPath = path.resolve(process.cwd(), opts.input);
  const outDir = path.resolve(process.cwd(), opts.outDir);
  const baseName = opts.name || path.basename(inputPath, path.extname(inputPath));

  if (!fs.existsSync(inputPath)) {
    console.error(`ERROR: Input GLB not found: ${inputPath}`);
    process.exit(1);
  }

  fs.mkdirSync(outDir, { recursive: true });
  const toktxBin = findToktx();
  console.log(`toktx: ${toktxBin ?? 'NOT FOUND (KTX2 pass will be skipped)'}`);

  for (const tier of opts.tiers) {
    const cfg = TIER_CONFIG[tier];
    if (!cfg) {
      console.error(`ERROR: Unknown tier "${tier}". Valid tiers: low, medium, high`);
      process.exit(1);
    }
    const outPath = path.join(outDir, `${baseName}_${cfg.suffix}.glb`);
    await optimizeTier(inputPath, outPath, tier, cfg, toktxBin, opts.skipKtx2);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
