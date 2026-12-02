#!/usr/bin/env node
/**
 * 3D Asset Budget Reporter (PROJEKT_BIBEL.md §6)
 *
 * Counts triangles, draw calls (mesh primitives), estimated GPU texture memory,
 * and file size for one or more GLB files and compares against Bibel §6 Medium budgets:
 *   - Visible triangles  <= 300,000 (Environment Medium <= 150,000)
 *   - Draw calls         <= 150
 *   - GPU texture memory <= 180 MB
 *   - Download size      <= 15 MB (playable base) / <= 45 MB (Medium total)
 *
 * Usage:
 *   node pipeline/report_budget.mjs [path/to/file.glb ...] [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const BUDGETS_MEDIUM = {
  maxTrianglesTotal: 300_000,
  maxTrianglesEnv: 150_000,
  maxDrawCalls: 150,
  maxTextureMemoryMB: 180,
  maxPlayableBaseMB: 15,
  maxMediumTotalMB: 45,
};

function findGlbs(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) findGlbs(full, out);
    else if (ent.name.toLowerCase().endsWith('.glb')) out.push(full);
  }
  return out;
}

function readGlbChunks(glbPath) {
  const buf = fs.readFileSync(glbPath);
  if (buf.length < 20 || buf.toString('ascii', 0, 4) !== 'glTF') {
    throw new Error(`Invalid GLB header: ${glbPath}`);
  }
  const jsonLen = buf.readUInt32LE(12);
  const jsonType = buf.readUInt32LE(16);
  if (jsonType !== 0x4e4f534a) {
    throw new Error(`Missing JSON chunk in ${glbPath}`);
  }
  const json = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
  const binOffset = 20 + jsonLen;
  let bin = Buffer.alloc(0);
  if (binOffset + 8 <= buf.length) {
    const binLen = buf.readUInt32LE(binOffset);
    const binType = buf.readUInt32LE(binOffset + 4);
    if (binType === 0x004e4942) {
      bin = buf.subarray(binOffset + 8, binOffset + 8 + binLen);
    }
  }
  return { fileSize: buf.length, json, bin };
}

function getImageDimensions(bytes, mimeType) {
  if (!bytes || bytes.length < 16) return null;
  // PNG
  if (mimeType === 'image/png' || (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)) {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), compressed: false };
  }
  // KTX2
  if (mimeType === 'image/ktx2' || (bytes[0] === 0xab && bytes[1] === 0x4b && bytes[2] === 0x54 && bytes[3] === 0x58)) {
    if (bytes.length >= 28) {
      return { width: bytes.readUInt32LE(20), height: bytes.readUInt32LE(24), compressed: true };
    }
  }
  // WebP
  if (mimeType === 'image/webp' || (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP')) {
    const chunk = bytes.toString('ascii', 12, 16);
    if (chunk === 'VP8X' && bytes.length >= 30) {
      const w = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
      const h = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
      return { width: w, height: h, compressed: false };
    }
    if (chunk === 'VP8 ' && bytes.length >= 30) {
      const w = bytes.readUInt16LE(26) & 0x3fff;
      const h = bytes.readUInt16LE(28) & 0x3fff;
      return { width: w, height: h, compressed: false };
    }
    if (chunk === 'VP8L' && bytes.length >= 25) {
      const bits = bytes.readUInt32LE(21);
      const w = (bits & 0x3fff) + 1;
      const h = ((bits >> 14) & 0x3fff) + 1;
      return { width: w, height: h, compressed: false };
    }
  }
  // JPEG
  if (mimeType === 'image/jpeg' || (bytes[0] === 0xff && bytes[1] === 0xd8)) {
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) { i++; continue; }
      const marker = bytes[i + 1];
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        return { width: bytes.readUInt16BE(i + 7), height: bytes.readUInt16BE(i + 5), compressed: false };
      }
      const segLen = bytes.readUInt16BE(i + 2);
      if (segLen < 2) break;
      i += 2 + segLen;
    }
  }
  return null;
}

function analyzeGlb(glbPath) {
  const { fileSize, json, bin } = readGlbChunks(glbPath);
  const accessors = json.accessors ?? [];
  const meshes = json.meshes ?? [];
  const nodes = json.nodes ?? [];
  const bufferViews = json.bufferViews ?? [];
  const images = json.images ?? [];

  // Count mesh usage across scene nodes (respecting EXT_mesh_gpu_instancing)
  const meshDrawCounts = new Map();
  let gpuInstancedNodes = 0;
  for (const node of nodes) {
    if (typeof node.mesh === 'number') {
      const hasInstancing = Boolean(node.extensions?.EXT_mesh_gpu_instancing);
      if (hasInstancing) gpuInstancedNodes++;
      meshDrawCounts.set(node.mesh, (meshDrawCounts.get(node.mesh) ?? 0) + 1);
    }
  }

  let totalTriangles = 0;
  let totalDrawCalls = 0;

  meshes.forEach((mesh, meshIdx) => {
    const instances = meshDrawCounts.get(meshIdx) ?? 1;
    for (const prim of mesh.primitives ?? []) {
      totalDrawCalls += instances;
      const mode = prim.mode ?? 4; // 4 = TRIANGLES
      let primTris = 0;
      if (typeof prim.indices === 'number' && accessors[prim.indices]) {
        const count = accessors[prim.indices].count ?? 0;
        if (mode === 4) primTris = Math.floor(count / 3);
        else if (mode === 5 || mode === 6) primTris = Math.max(0, count - 2);
      } else if (typeof prim.attributes?.POSITION === 'number' && accessors[prim.attributes.POSITION]) {
        const count = accessors[prim.attributes.POSITION].count ?? 0;
        if (mode === 4) primTris = Math.floor(count / 3);
      }
      totalTriangles += primTris * instances;
    }
  });

  // Estimate GPU texture memory (RGBA8 * 1.333 mipmap factor for uncompressed; ~1 byte/px * 1.333 for KTX2)
  let gpuTexBytes = 0;
  let ktx2Count = 0;
  for (const img of images) {
    let bytes = null;
    if (typeof img.bufferView === 'number' && bufferViews[img.bufferView]) {
      const bv = bufferViews[img.bufferView];
      const off = bv.byteOffset ?? 0;
      bytes = bin.subarray(off, off + bv.byteLength);
    }
    const dim = getImageDimensions(bytes, img.mimeType);
    if (dim) {
      if (dim.compressed) ktx2Count++;
      const bytesPerPixel = dim.compressed ? 1 : 4;
      gpuTexBytes += Math.round(dim.width * dim.height * bytesPerPixel * 1.333);
    } else if (bytes) {
      gpuTexBytes += bytes.length * 4;
    }
  }

  const sizeMB = fileSize / (1024 * 1024);
  const texMB = gpuTexBytes / (1024 * 1024);

  return {
    file: path.relative(ROOT, glbPath).replace(/\\/g, '/'),
    fileSizeMB: Number(sizeMB.toFixed(2)),
    triangles: totalTriangles,
    drawCalls: totalDrawCalls,
    meshes: meshes.length,
    nodes: nodes.length,
    images: images.length,
    ktx2Images: ktx2Count,
    gpuInstancedNodes,
    textureMemoryMB: Number(texMB.toFixed(2)),
    extensions: json.extensionsUsed ?? [],
    checks: {
      trianglesMediumTotal: totalTriangles <= BUDGETS_MEDIUM.maxTrianglesTotal,
      trianglesEnvMedium: totalTriangles <= BUDGETS_MEDIUM.maxTrianglesEnv,
      drawCallsMedium: totalDrawCalls <= BUDGETS_MEDIUM.maxDrawCalls,
      textureMemoryMedium: texMB <= BUDGETS_MEDIUM.maxTextureMemoryMB,
      playableBaseSize: sizeMB <= BUDGETS_MEDIUM.maxPlayableBaseMB,
    },
  };
}

function main() {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const targets = args.filter((a) => !a.startsWith('--'));
  const glbPaths = targets.length > 0
    ? targets.map((t) => path.resolve(process.cwd(), t))
    : findGlbs(path.join(ROOT, 'public', 'scenes'));

  if (glbPaths.length === 0) {
    console.log('No GLB files found.');
    process.exit(0);
  }

  const reports = glbPaths.map(analyzeGlb);

  if (asJson) {
    console.log(JSON.stringify({ budgets: BUDGETS_MEDIUM, files: reports }, null, 2));
    return;
  }

  console.log('=== ostern-live.de Asset Budget Report (Bibel §6 Medium) ===\n');
  for (const r of reports) {
    const ok = (b) => (b ? 'PASS' : 'OVER');
    console.log(`File:             ${r.file}`);
    console.log(`  Download Size:  ${r.fileSizeMB} MB  (<= ${BUDGETS_MEDIUM.maxPlayableBaseMB} MB base: ${ok(r.checks.playableBaseSize)})`);
    console.log(`  Triangles:      ${r.triangles.toLocaleString('en-US')}  (<= 300k total: ${ok(r.checks.trianglesMediumTotal)}, <= 150k env: ${ok(r.checks.trianglesEnvMedium)})`);
    console.log(`  Draw Calls:     ${r.drawCalls}  (<= ${BUDGETS_MEDIUM.maxDrawCalls}: ${ok(r.checks.drawCallsMedium)})`);
    console.log(`  GPU Tex Memory: ${r.textureMemoryMB} MB (${r.images} textures, ${r.ktx2Images} KTX2)  (<= ${BUDGETS_MEDIUM.maxTextureMemoryMB} MB: ${ok(r.checks.textureMemoryMedium)})`);
    console.log(`  Extensions:     ${r.extensions.join(', ') || '(none)'}`);
    console.log('');
  }
}

main();
