---
name: blender-gltf-webgpu-pipeline
description: >-
  Documents Blender 5.3, glTF 2.0 export, Cycles HDR lightmap/probe baking,
  and optimize_assets.mjs rules for ostern-live.de 3D environments, props,
  characters, and animations. Activate whenever editing .blend files, writing
  Blender Python scripts, baking maps, or exporting/optimizing GLBs for
  Three.js WebGPU.
---

# Blender 5.3 → glTF 2.0 → Three.js WebGPU Asset Pipeline

Battle-tested rules from M0, M0.5, and M2 (`hof-am-brunnen_master.blend`, `pipeline/optimize_assets.mjs`, `tools/spike-viewer/main.ts`). Prevents silent glTF material failures, WebGPU AO blotches, and broken exports.

## 1. Blender MCP & Headless Execution (`Blender 5.3`)

- Check `get_addon_status` first. If `localhost:9876` is disconnected, run headless CLI with temp redirected to `G:`:
  ```powershell
  $env:TEMP = 'G:\tmp\blender'; $env:TMP = 'G:\tmp\blender'
  & "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b "blender\hof-am-brunnen_master.blend" -P "<script.py>"
  ```
- **Context safety:** In MCP and headless runs, `bpy.context.active_object` is often `None` (`AttributeError: 'Context' object has no attribute 'active_object'`). Always reference objects explicitly via `bpy.data.objects[name]` or `with bpy.context.temp_override(...)`.
- **BMesh safety:** Never hold `BMVert`/`BMFace` references across `bmesh.ops.delete`, `dissolve_*`, or `subdivide_*` calls (`ReferenceError: BMesh data of type BMVert has been removed`). Re-query verts/faces after topology ops.

## 2. Critical glTF 2.0 Material & UV Export Traps

1. **Color Tinting (`baseColorFactor`) MUST use `Mix` Multiply:**
   - Blender's glTF exporter only exports a solid tint alongside a texture when an `Image Texture` feeds `A` and the tint color feeds `B` of a `ShaderNodeMix` (`data_type='RGBA'`, `blend_type='MULTIPLY'`, `Factor=1.0`) wired directly to `Principled BSDF → Base Color`.
   - `Hue/Saturation`, `ColorRamp`, `RGB Curves`, or `Mix` with `Factor < 1.0` are silently dropped or collapsed in glTF (caused all 6 laundry cloths to render identical tan in WebGPU).
   - **Verify:** Read the exported GLB JSON and inspect `materials[i].pbrMetallicRoughness.baseColorFactor` to confirm distinct values.
2. **Object-AO (`occlusionTexture` on `UV0`) vs. Tiled UVs:**
   - Wire `glTF Material Output → Occlusion` **ONLY** on materials whose meshes have a unique, non-overlapping `0..1` `UV0` unwrap.
   - **Never** leave a baked AO map attached to a material with tiled/repeating `UV0` (planks, workbench, burlap, cloth, rope). Three.js tiles the dark AO across the surface and creates dark blotches in WebGPU.
3. **Procedural PNG Vertical Flip (`PIL` / `NumPy`):**
   - PNG arrays are indexed top-down (`row 0 = top`), whereas Blender/glTF UVs place `V = 0` at the bottom (`V = 1` at top). Always flip vertical gradients (`arr[::-1]`) when writing procedural coat/skin/garment maps.
4. **Timber / Beam Longitudinal UVs:**
   - On multi-board textures like `plank_flooring_03` (14 horizontal boards along `V`), map every beam/post/plank with its **long axis along `U`** and clamp `V` inside a single board strip. Never box-project vertical posts across multiple boards (creates horizontal "zebra/barcode" stripes).
5. **Architecture & Grounding Checks (before Bake):**
   - Seal all masonry quoin corners, door jambs, parapet rims, and well inner shafts with solid mortar backing so zero black holes appear from oblique or bird's-eye angles.
   - Close ground-level alley/passage ends with darkened architectural closures (no open sky voids at ground level).
   - Build stone arches from radial wedge voussoirs (≥ 9–11 blocks, ~1–2 cm mortar joints) + solid spandrel walls.
   - Plant all stairs, props, animals, and characters firmly at `Z <= 0.0` (e.g., `-0.003` to `-0.08 m`) so nothing floats.

## 3. Unclamped 32-Bit HDR Lightmaps & Local Reflection Probes

- **Lightmaps (`UV1`):**
  - Bake `DIFFUSE` (`DIRECT + INDIRECT`, `use_pass_color = False`) into **32-bit float unclamped EXR** (`view_transform='Raw'`, `color_depth='32'`). Never bake into clamped 8-bit PNG (clips sunlight > 1.0 and dulls highlights!).
  - Inspect `p95` and `max` irradiance per atlas, set `lightmapScale` in `lighting.json` accordingly, and encode `512`, `1k`, and `2k` tiers via `toktx` (`UASTC` + `Zstd`).
- **Local Reflection Probes (`Wassertrog` & `Hofbrunnen`):**
  - Hide only the water surface mesh (`PROP_WaterTrough_Surface`, `PROP_CourtyardWell_Water`) during probe capture; keep the water stream & splash visible.
  - Render equirectangular panorama both as `512×256` PNG → `.ktx2` (for `spike-viewer`) and `256×128` Radiance `.hdr` (for `src/engine/lighting.ts`).

## 4. `pipeline/optimize_assets.mjs` Rules (Environment & Characters)

- **Exact transform order matters:**
  1. `dedup()`
  2. `prune({ keepAttributes: true, keepLeaves: true, propertyTypes: ['TEXTURE', 'MATERIAL', 'MESH'] })` — **critical** so `UV1` (lightmaps), `COLOR_0` (weathering/wetness), and all **16 character morph targets / shapekeys** are never stripped!
  3. Slot-aware texture resize via `sharp` (`aoMaxSize: 256`, `mrMaxSize: 512`, `normalMaxSize: 512/1024`, `baseColor: 512/1024/2048`).
  4. `toktx` KTX2 transcoding:
     - **UASTC (+ RDO + Zstd 18):** `normalTexture`, `occlusionTexture`, `metallicRoughnessTexture` (linear data maps — never ETC1S!).
     - **ETC1S:** `baseColorTexture`, `emissiveTexture`.
  5. **`meshopt` MUST run LAST (after KTX2)** via `gltf-transform meshopt`; running `uastc`/`etc1s` after `meshopt` silently strips `EXT_meshopt_compression`.
- **Character GLB Verification (`M3`):** After `optimize_assets.mjs`, verify in GLB JSON that all 16 Rhubarb/ARKit shapekeys (`viseme_A..H`, `viseme_X`, `eyeBlink_L/R`, `browInnerUp`, `browDown`, `mouthSmile`, `mouthFrown`, `jawOpen`), all 56 master bones, and UASTC normal/AO/MR maps survived intact.
- **Budget Verification:** Always run `node pipeline/report_budget.mjs --json` and check:
  - Medium Env `<= 150,000` tris, `<= 150` draw calls, `<= 15 MB` playable base, `<= 45 MB` Medium total, `<= 180 MB` VRAM.
  - Every tier GLB (including `*_high.glb`) strictly `< 25,000,000` bytes decimal.

## 5. Three.js WebGPU / TSL Parity Notes

- Use **only** `NodeMaterial` / `three/tsl` (`MeshStandardNodeMaterial`, `MeshPhysicalNodeMaterial`, `MeshBasicNodeMaterial`) — zero classic GLSL `ShaderMaterial`.
- Match Cycles AgX brightness on the sky dome (`horizonCol`/`zenithCol`) and keep water reflections organic (Fresnel + subtle world-space noise; avoid bright concentric additive rings that look like artificial bullseyes).
- For character close-ups (`M3`), activate the local `1024×1024` real-time sun shadow frustum (3–4 m radius around active NPC) so headscarf, nose, eye sockets, and upper lip cast crisp self-shadows.
